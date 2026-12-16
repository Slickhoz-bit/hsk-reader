package com.hskreader.app;

import android.annotation.SuppressLint;
import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.MediaRecorder;
import android.util.Base64;
import android.util.Log;

import com.k2fsa.sherpa.onnx.AlignmentInterval;
import com.k2fsa.sherpa.onnx.AlignmentTier;
import com.k2fsa.sherpa.onnx.EndpointConfig;
import com.k2fsa.sherpa.onnx.EndpointRule;
import com.k2fsa.sherpa.onnx.FeatureConfig;
import com.k2fsa.sherpa.onnx.ForcedAligner;
import com.k2fsa.sherpa.onnx.ForcedAlignerConfig;
import com.k2fsa.sherpa.onnx.ForcedAlignmentResult;
import com.k2fsa.sherpa.onnx.OfflineStream;
import com.k2fsa.sherpa.onnx.OnlineModelConfig;
import com.k2fsa.sherpa.onnx.OnlineRecognizer;
import com.k2fsa.sherpa.onnx.OnlineRecognizerConfig;
import com.k2fsa.sherpa.onnx.OnlineRecognizerResult;
import com.k2fsa.sherpa.onnx.OnlineStream;
import com.k2fsa.sherpa.onnx.OnlineTransducerModelConfig;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/**
 * On-device speech engines (sherpa-onnx): a streaming zipformer recognizer for Chinese with per-character
 * timestamps and confidences, and a forced aligner that places the known text's syllables and phones on the
 * recording. Models are opt-in downloads from the app's GitHub "models" release into the app's files.
 *
 * Events are reported through {@link Listener}; the activity forwards them to the page with the same names the
 * Google recognizer path uses (speech, rms, partial, final, end, error) plus asrx (tokens/timestamps/probs),
 * pcm (the utterance, base64 16-bit) and align (forced alignment).
 */
class SherpaEngine {
    interface Listener { void emit(String name, String value); }

    static final String MODELS_URL = "https://github.com/Slickhoz-bit/hsk-reader/releases/download/models/";
    static final String ASR_ID = "asr-zh-14M", FA_ID = "fa-zh", TONE_ID = ToneModel.ID;
    private static final int SR = 16000;

    private final File root;
    private final Listener out;
    private OnlineRecognizer rec;
    private ForcedAligner fa;
    private final ToneModel tone = new ToneModel();
    private volatile String faErr = "", asrErr = "";
    private volatile long lastToneMs = -1, lastAlignMs = -1;
    boolean installing() { return INSTALLING.get(); }
    /** test hook: feed audio as if it had been recorded (16 kHz mono) */
    void setLastPcm(float[] pcm) { lastPcm = pcm == null ? new float[0] : pcm; }
    private volatile boolean loading = false, running = false, stopping = false;
    private Thread worker;
    private float[] lastPcm = new float[0];
    /** One installer per process, whatever instance asked: a recreated activity (or the CI self-test racing a page request)
     *  used to start a second download of the same zip into the same .part file, and one of the two then failed the checksum. */
    private static final java.util.concurrent.atomic.AtomicBoolean INSTALLING = new java.util.concurrent.atomic.AtomicBoolean(false);
    private static Boolean libOk = null;
    private static String libErr = "";

    SherpaEngine(File filesDir, Listener out) { this.root = new File(filesDir, "models"); this.out = out; }

    /** Can the JNI library be loaded on this phone (right ABI, not stripped)? */
    static synchronized boolean libAvailable() {
        if (libOk != null) return libOk;
        try { System.loadLibrary("sherpa-onnx-jni"); libOk = true; }
        catch (Throwable t) { Log.w("HSK", "sherpa-onnx library unavailable: " + t); libOk = false; libErr = String.valueOf(t.getMessage() == null ? t : t.getMessage()); }
        return libOk;
    }
    static String libError() { libAvailable(); return libErr; }

    File dir(String id) { return new File(root, id); }
    boolean installed(String id) {
        File d = dir(id);
        if (ASR_ID.equals(id)) return new File(d, "tokens.txt").exists() && new File(d, "encoder.onnx").exists() && new File(d, "decoder.onnx").exists() && new File(d, "joiner.onnx").exists();
        if (FA_ID.equals(id)) return new File(d, "final.alimdl").exists() && new File(d, "lexicon.txt").exists() && new File(d, "meta.json").exists() && new File(d, "tree").exists();
        if (TONE_ID.equals(id)) { for (String f : ToneModel.FILES) if (!new File(d, f).exists()) return false; return true; }
        return false;
    }
    boolean ready() { return rec != null; }
    boolean faReady() { return fa != null; }
    boolean toneReady() { return tone.ready(); }
    boolean isRunning() { return running; }

    String status() {
        JSONObject o = new JSONObject();
        try {
            o.put("lib", libAvailable()); o.put("libError", libError()); o.put("faError", faErr); o.put("toneError", tone.error()); o.put("asrError", asrErr); o.put("toneMs", lastToneMs); o.put("alignMs", lastAlignMs); o.put("abi", android.os.Build.SUPPORTED_ABIS.length > 0 ? android.os.Build.SUPPORTED_ABIS[0] : ""); o.put("ready", ready()); o.put("fa", faReady()); o.put("tone", toneReady()); o.put("loading", loading); o.put("installing", INSTALLING.get());
            JSONObject m = new JSONObject();
            m.put(ASR_ID, installed(ASR_ID)); m.put(FA_ID, installed(FA_ID)); m.put(TONE_ID, installed(TONE_ID));
            o.put("models", m);
            long bytes = 0; if (root.exists()) for (File f : root.listFiles() == null ? new File[0] : root.listFiles()) bytes += size(f);
            o.put("bytes", bytes);
        } catch (Exception ignored) { }
        return o.toString();
    }
    private static long size(File f) { if (f.isFile()) return f.length(); long s = 0; File[] l = f.listFiles(); if (l != null) for (File x : l) s += size(x); return s; }

    /* ---------- install: download zip from the models release, verify sha256 from models.json, unzip ---------- */
    void install(String[] ids) {
        if (!INSTALLING.compareAndSet(false, true)) return;
        try { startInstall(ids); } catch (Throwable e) { INSTALLING.set(false); throw e; }
    }
    private void startInstall(String[] ids) {
        new Thread(() -> {
            try {
                JSONObject manifest = new JSONObject(fetchText(MODELS_URL + "models.json?t=" + System.currentTimeMillis()));
                for (String id : ids) {
                    if (installed(id)) { progress(id, 1.0, "installed"); continue; }
                    JSONObject m = manifest.optJSONObject(id);
                    if (m == null) { out.emit("install", json(id, 0, "error", "unknown model " + id)); continue; }
                    String file = m.getString("file"), sha = m.optString("sha256", ""); long bytes = m.optLong("bytes", 0);
                    File tmp = new File(root, id + ".zip.part"); root.mkdirs();
                    download(MODELS_URL + file, tmp, bytes, id);
                    if (!sha.isEmpty() && !sha.equalsIgnoreCase(sha256(tmp))) { tmp.delete(); out.emit("install", json(id, 0, "error", "download damaged (checksum)")); continue; }
                    File d = dir(id); deleteTree(d); d.mkdirs();
                    try (ZipInputStream z = new ZipInputStream(new java.io.BufferedInputStream(new java.io.FileInputStream(tmp)))) {
                        ZipEntry e; byte[] buf = new byte[65536];
                        while ((e = z.getNextEntry()) != null) {
                            String name = new File(e.getName()).getName();
                            if (e.isDirectory() || name.isEmpty() || name.startsWith(".")) continue;
                            try (FileOutputStream fo = new FileOutputStream(new File(d, name))) { int n; while ((n = z.read(buf)) > 0) fo.write(buf, 0, n); }
                        }
                    }
                    tmp.delete();
                    progress(id, 1.0, installed(id) ? "installed" : "error");
                }
                out.emit("install", json("all", 1, "done", ""));
            } catch (Exception e) {
                Log.w("HSK", "model install failed: " + e);
                out.emit("install", json("all", 0, "error", e.getClass().getSimpleName() + (e.getMessage() != null ? ": " + e.getMessage() : "")));
            } finally { INSTALLING.set(false); }
        }, "hsk-install").start();
    }
    private void progress(String id, double p, String state) { out.emit("install", json(id, p, state, "")); }
    private static String json(String id, double p, String state, String msg) {
        try { JSONObject o = new JSONObject(); o.put("id", id); o.put("progress", p); o.put("state", state); if (!msg.isEmpty()) o.put("message", msg); return o.toString(); } catch (Exception e) { return "{}"; }
    }
    private void download(String url, File dst, long expect, String id) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(15000); c.setReadTimeout(60000); c.setInstanceFollowRedirects(true);
        c.setRequestProperty("User-Agent", "HSKReader");
        long total = c.getContentLengthLong() > 0 ? c.getContentLengthLong() : expect, done = 0, lastEmit = 0;
        try (InputStream in = c.getInputStream(); FileOutputStream fo = new FileOutputStream(dst)) {
            byte[] buf = new byte[65536]; int n;
            while ((n = in.read(buf)) > 0) {
                fo.write(buf, 0, n); done += n;
                long now = System.currentTimeMillis();
                if (now - lastEmit > 400) { lastEmit = now; progress(id, total > 0 ? Math.min(0.99, (double) done / total) : 0, "downloading"); }
            }
        } finally { c.disconnect(); }
    }
    private static String fetchText(String url) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(10000); c.setReadTimeout(20000); c.setInstanceFollowRedirects(true);
        c.setRequestProperty("User-Agent", "HSKReader");
        try (InputStream in = c.getInputStream()) {
            java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream(); byte[] buf = new byte[16384]; int n;
            while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
            return bo.toString("UTF-8");
        } finally { c.disconnect(); }
    }
    private static String sha256(File f) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        try (InputStream in = new java.io.FileInputStream(f)) { byte[] buf = new byte[65536]; int n; while ((n = in.read(buf)) > 0) md.update(buf, 0, n); }
        StringBuilder sb = new StringBuilder(); for (byte b : md.digest()) sb.append(String.format(Locale.US, "%02x", b)); return sb.toString();
    }
    private static void deleteTree(File f) { if (f == null || !f.exists()) return; File[] l = f.listFiles(); if (l != null) for (File x : l) deleteTree(x); f.delete(); }
    void remove() { stop(); release(); deleteTree(root); }

    /* ---------- load ---------- */
    /** Creates the recognizer (and the aligner when its model is installed). Heavy: run off the UI thread. */
    synchronized boolean load() {
        if (rec != null) return true;
        if (!libAvailable() || !installed(ASR_ID)) return false;
        loading = true;
        try {
            File d = dir(ASR_ID);
            OnlineTransducerModelConfig t = new OnlineTransducerModelConfig();
            t.setEncoder(new File(d, "encoder.onnx").getAbsolutePath());
            t.setDecoder(new File(d, "decoder.onnx").getAbsolutePath());
            t.setJoiner(new File(d, "joiner.onnx").getAbsolutePath());
            OnlineModelConfig mc = new OnlineModelConfig();
            mc.setTransducer(t); mc.setTokens(new File(d, "tokens.txt").getAbsolutePath()); mc.setNumThreads(2); mc.setModelType("zipformer");
            OnlineRecognizerConfig cfg = new OnlineRecognizerConfig();
            cfg.setModelConfig(mc); cfg.setFeatConfig(new FeatureConfig(SR, 80, 0.0f));
            cfg.setEnableEndpoint(true); cfg.setDecodingMethod("greedy_search");
            cfg.setEndpointConfig(new EndpointConfig(new EndpointRule(false, 2.4f, 0.0f), new EndpointRule(true, 1.2f, 0.0f), new EndpointRule(false, 0.0f, 30.0f)));
            rec = new OnlineRecognizer(null, cfg);
            if (installed(FA_ID) && fa == null) {
                try {
                    File fd = dir(FA_ID);
                    ForcedAlignerConfig fc = new ForcedAlignerConfig();
                    fc.setModelDir(fd.getAbsolutePath()); fc.setLexicon(new File(fd, "lexicon.txt").getAbsolutePath());
                    fa = new ForcedAligner(null, fc);
                } catch (Throwable e) { Log.w("HSK", "forced aligner failed to load: " + e); fa = null; faErr = String.valueOf(e); }
            }
            if (installed(TONE_ID) && !tone.ready()) tone.load(dir(TONE_ID));
            return true;
        } catch (Throwable e) {
            Log.w("HSK", "sherpa load failed: " + e); rec = null; asrErr = String.valueOf(e); return false;
        } finally { loading = false; }
    }
    synchronized void release() { try { if (rec != null) rec.release(); } catch (Throwable ignored) { } rec = null; try { if (fa != null) fa.release(); } catch (Throwable ignored) { } fa = null; tone.close(); }

    /* ---------- recognition ---------- */
    /** @param readMode stop at the first endpoint (one utterance, keep its audio); otherwise run until stop(), one final per segment. */
    @SuppressLint("MissingPermission")
    synchronized boolean start(boolean readMode, int maxSeconds) {
        if (rec == null || running) return false;
        running = true; stopping = false;
        worker = new Thread(() -> runLoop(readMode, maxSeconds), "hsk-asr");
        worker.start();
        return true;
    }
    void stop() { stopping = true; }

    @SuppressLint("MissingPermission")
    private void runLoop(boolean readMode, int maxSeconds) {
        AudioRecord ar = null;
        OnlineStream stream = null;
        try {
            int min = AudioRecord.getMinBufferSize(SR, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
            ar = new AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION, SR, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, Math.max(min, SR * 2));
            if (ar.getState() != AudioRecord.STATE_INITIALIZED) { out.emit("error", "audio"); out.emit("end", ""); return; }
            ar.startRecording();
            stream = rec.createStream("");
            out.emit("speech", "ready");
            short[] buf = new short[SR / 10];          // 100 ms
            float[] fbuf = new float[buf.length];
            float[] keep = new float[SR * Math.max(5, Math.min(maxSeconds, 60))];
            int kept = 0; boolean began = false; String lastText = ""; long t0 = System.currentTimeMillis(), lastRms = 0;
            int segStart = 0;
            while (!stopping) {
                int n = ar.read(buf, 0, buf.length);
                if (n <= 0) continue;
                double s = 0;
                for (int i = 0; i < n; i++) { fbuf[i] = buf[i] / 32768f; s += fbuf[i] * fbuf[i]; }
                double rms = Math.sqrt(s / n), db = 20 * Math.log10(rms + 1e-6);
                if (kept + n <= keep.length) { System.arraycopy(fbuf, 0, keep, kept, n); kept += n; }
                if (!began && db > -38) { began = true; out.emit("speech", "begin"); }
                long now = System.currentTimeMillis();
                if (now - lastRms > 120) { lastRms = now; out.emit("rms", String.format(Locale.US, "%.1f", Math.max(-2, Math.min(10, (db + 60) / 6)))); }
                float[] chunk = n == fbuf.length ? fbuf : java.util.Arrays.copyOf(fbuf, n);
                stream.acceptWaveform(chunk, SR);
                while (rec.isReady(stream)) rec.decode(stream);
                OnlineRecognizerResult r = rec.getResult(stream);
                String text = r.getText();
                if (!text.equals(lastText)) { lastText = text; if (!text.isEmpty()) out.emit("partial", text); }
                boolean endpoint = rec.isEndpoint(stream);
                if (endpoint && !text.isEmpty()) {
                    if (readMode) break;
                    emitFinal(r, false, keep, segStart, kept);
                    rec.reset(stream); lastText = ""; segStart = kept;
                } else if (endpoint && began && now - t0 > 8000 && readMode) break;   // spoke, then long silence without text
                if (now - t0 > maxSeconds * 1000L) break;
            }
            stream.inputFinished();
            while (rec.isReady(stream)) rec.decode(stream);
            OnlineRecognizerResult r = rec.getResult(stream);
            lastPcm = java.util.Arrays.copyOf(keep, kept);
            if (readMode || !r.getText().isEmpty()) emitFinal(r, readMode, keep, segStart, kept);
            else { out.emit("alts", "[]"); out.emit("final", ""); }
            out.emit("end", "");
        } catch (Throwable e) {
            Log.w("HSK", "sherpa run failed: " + e);
            out.emit("error", "error_sherpa"); out.emit("end", "");
        } finally {
            try { if (ar != null) { ar.stop(); ar.release(); } } catch (Throwable ignored) { }
            try { if (stream != null) stream.release(); } catch (Throwable ignored) { }
            running = false; stopping = false;
        }
    }

    private void emitFinal(OnlineRecognizerResult r, boolean withPcm, float[] keep, int from, int to) {
        String text = r.getText();
        try {
            JSONObject x = new JSONObject();
            JSONArray toks = new JSONArray(), ts = new JSONArray(), ps = new JSONArray();
            String[] tokens = r.getTokens(); float[] times = r.getTimestamps(), probs = r.getYsProbs();
            for (int i = 0; i < tokens.length; i++) { toks.put(tokens[i]); ts.put(i < times.length ? Math.round(times[i] * 100) / 100.0 : 0); ps.put(i < probs.length ? Math.round(probs[i] * 100) / 100.0 : 0); }
            x.put("text", text); x.put("tokens", toks); x.put("timestamps", ts); x.put("probs", ps);
            x.put("start", Math.round(from / (double) SR * 100) / 100.0); x.put("dur", Math.round((to - from) / (double) SR * 100) / 100.0);
            double conf = 0; for (int i = 0; i < probs.length; i++) conf += Math.exp(probs[i]); conf = probs.length > 0 ? conf / probs.length : 0;
            x.put("conf", Math.round(conf * 100) / 100.0);
            out.emit("asrx", x.toString());
            JSONArray alts = new JSONArray(); JSONObject a = new JSONObject(); a.put("t", text); a.put("c", Math.round(conf * 100) / 100.0); alts.put(a);
            out.emit("alts", alts.toString());
        } catch (Exception ignored) { }
        out.emit("final", text);
        if (withPcm && to - from > 0 && to - from <= SR * 25) {
            ByteBuffer bb = ByteBuffer.allocate((to - from) * 2).order(ByteOrder.LITTLE_ENDIAN);
            for (int i = from; i < to; i++) bb.putShort((short) Math.max(-32768, Math.min(32767, Math.round(keep[i] * 32767))));
            out.emit("pcm", Base64.encodeToString(bb.array(), Base64.NO_WRAP));
        }
    }

    /* ---------- forced alignment of the last utterance against a known text ---------- */
    /** IPA initials in the aligner's phone set; the rime starts after one of these */
    private static final java.util.Set<String> INITIALS = new java.util.HashSet<>(java.util.Arrays.asList("f","h","k","kʰ","l","m","n","p","pʰ","s","t","ts","tsʰ","tɕ","tɕʰ","tʰ","x","ɕ","ʂ","ʈʂ","ʈʂʰ","ʐ","ɻ"));

    String align(String text) { return align(text, null); }

    /** @param finalsJson optional JSON array of the syllables' finals in the tone model's spelling (["uo","iii","ve","eng"]);
     *  with it, the result carries "ear": per syllable the posterior over its own five tones [t1,t2,t3,t4,neutral] (or null). */
    String align(String text, String finalsJson) {
        if (lastPcm.length < SR / 4 || text == null || text.isEmpty()) return "";
        if (fa == null) {
            if (!tone.ready()) return "";
            try { long t0 = System.currentTimeMillis(); String tj = tone.run(lastPcm); lastToneMs = System.currentTimeMillis() - t0; if (tj.isEmpty()) return ""; JSONObject o = new JSONObject(); o.put("tone", new JSONObject(tj)); return o.toString(); } catch (Throwable e) { return ""; }
        }
        long tA = System.currentTimeMillis();
        try {
            OfflineStream st = fa.createStream();
            st.acceptWaveform(lastPcm, SR);
            ForcedAlignmentResult res = fa.compute(st, text);
            st.release();
            lastAlignMs = System.currentTimeMillis() - tA;
            JSONObject o = new JSONObject(); o.put("duration", res.getDuration()); o.put("alignMs", lastAlignMs);
            if (tone.ready()) { long t1 = System.currentTimeMillis(); String tj = tone.run(lastPcm); lastToneMs = System.currentTimeMillis() - t1; if (!tj.isEmpty()) o.put("tone", new JSONObject(tj)); }
            for (AlignmentTier tier : res.getTiers()) {
                JSONArray arr = new JSONArray();
                for (AlignmentInterval iv : tier.getIntervals()) { JSONObject j = new JSONObject(); j.put("t", iv.getText()); j.put("a", Math.round(iv.getStart() * 1000) / 1000.0); j.put("b", Math.round(iv.getEnd() * 1000) / 1000.0); arr.put(j); }
                o.put(tier.getName(), arr);
            }
            if (finalsJson != null && !finalsJson.isEmpty() && tone.ready() && tone.frames() > 0) {
                try {
                    JSONArray fins = new JSONArray(finalsJson), words = o.optJSONArray("words"), phones = o.optJSONArray("phones"), ear = new JSONArray();
                    int k = 0;
                    for (int i = 0; words != null && i < words.length() && k < fins.length(); i++) {
                        JSONObject w = words.getJSONObject(i); String t = w.optString("t", "");
                        if (t.isEmpty() || t.equals("<eps>") || !t.codePoints().anyMatch(cp -> cp >= 0x4e00 && cp <= 0x9fff)) continue;
                        int a = (int) Math.round(w.getDouble("a") * 100), b = (int) Math.round(w.getDouble("b") * 100);
                        for (int j = 0; phones != null && j < phones.length(); j++) {   // skip the initial consonant: the tone lives on the rime
                            JSONObject ph = phones.getJSONObject(j); int pa = (int) Math.round(ph.getDouble("a") * 100), pb = (int) Math.round(ph.getDouble("b") * 100);
                            if (pa <= a + 1 && pb > a && pb < b && INITIALS.contains(ph.optString("t", ""))) { a = pb; break; }
                        }
                        double[] q = tone.restricted(fins.optString(k, ""), a, b);
                        ear.put(q == null ? JSONObject.NULL : new JSONArray().put(q[0]).put(q[1]).put(q[2]).put(q[3]).put(q[4]));
                        k++;
                    }
                    o.put("ear", ear);
                } catch (Throwable e) { Log.w("HSK", "ear failed: " + e); }
            }
            return o.toString();
        } catch (Throwable e) { Log.w("HSK", "align failed: " + e); return ""; }
    }
}
