package com.hskreader.app;

import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.nio.FloatBuffer;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.Collections;
import java.util.Iterator;

import ai.onnxruntime.OnnxTensor;
import ai.onnxruntime.OrtEnvironment;
import ai.onnxruntime.OrtSession;

/**
 * Frame-level Mandarin phone classifier (charsiu zh_w2v2_tiny_fc_10ms, exported to int8 ONNX by the models
 * workflow). Every 10 ms frame gets a distribution over initials and tonal finals; the page combines those with the
 * forced alignment to judge each syllable's tone from the spectrum (independently of the pitch track) and to spot
 * initial/final substitutions.
 */
class ToneModel {
    static final String ID = "tone-zh";
    static final String[] FILES = {"model.onnx", "vocab.json", "meta.json"};

    private OrtEnvironment env;
    private OrtSession sess;
    private String[] vocab = new String[0];
    private final java.util.HashMap<String, Integer> vocabIdx = new java.util.HashMap<>();
    private float[][] lastP = null;          // posteriors of the last run, T × V (for final-restricted syllable reads)
    private int[] toneOf = new int[0];      // per token: 0 = no tone (initial, silence), 1..5
    private int samplesPerFrame = 160;
    private String inputName = "input_values";
    private volatile boolean ready = false;
    private volatile String error = "";

    boolean ready() { return ready; }
    String error() { return error; }

    boolean load(File dir) {
        try {
            JSONObject v = new JSONObject(new String(Files.readAllBytes(new File(dir, "vocab.json").toPath()), StandardCharsets.UTF_8));
            int n = 0; for (Iterator<String> it = v.keys(); it.hasNext(); ) { int id = Integer.parseInt(it.next()); if (id + 1 > n) n = id + 1; }
            vocab = new String[n]; toneOf = new int[n];
            for (Iterator<String> it = v.keys(); it.hasNext(); ) {
                String k = it.next(); int id = Integer.parseInt(k); String t = v.getString(k); vocab[id] = t; vocabIdx.put(t, id);
                char last = t.isEmpty() ? ' ' : t.charAt(t.length() - 1);
                toneOf[id] = (last >= '1' && last <= '5' && !t.startsWith("[")) ? last - '0' : 0;
            }
            try { JSONObject m = new JSONObject(new String(Files.readAllBytes(new File(dir, "meta.json").toPath()), StandardCharsets.UTF_8)); samplesPerFrame = m.optInt("samples_per_frame", 160); } catch (Exception ignored) { }
            env = OrtEnvironment.getEnvironment();
            OrtSession.SessionOptions so = new OrtSession.SessionOptions();
            int cores = Runtime.getRuntime().availableProcessors();
            so.setIntraOpNumThreads(Math.max(2, Math.min(4, cores - 2)));   // the classifier is the slow part: 2.6-3.0 s per 2 s of audio at 2 threads on the CI emulator
            sess = env.createSession(new File(dir, "model.onnx").getAbsolutePath(), so);
            inputName = sess.getInputNames().iterator().next();
            ready = true;
            return true;
        } catch (Throwable e) { Log.w("HSK", "tone model failed to load: " + e); ready = false; error = String.valueOf(e); return false; }
    }

    void close() { try { if (sess != null) sess.close(); } catch (Throwable ignored) { } sess = null; ready = false; }

    /** Runs the classifier on 16 kHz audio. Returns JSON: {ms, n, runs:[[token, startFrame, endFrame, meanProb]...], tone:[5 ints per frame, 0..100]} */
    String run(float[] pcm) {
        if (!ready || pcm == null || pcm.length < samplesPerFrame * 10) return "";
        try {
            // zero mean, unit variance over the utterance (the model's feature extractor does the same)
            double mean = 0; for (float x : pcm) mean += x; mean /= pcm.length;
            double var = 0; for (float x : pcm) var += (x - mean) * (x - mean); var /= pcm.length;
            float sd = (float) Math.sqrt(var + 1e-7);
            float[] in = new float[pcm.length]; for (int i = 0; i < pcm.length; i++) in[i] = (float) ((pcm[i] - mean) / sd);
            long t0 = System.currentTimeMillis();
            float[][][] logits;
            try (OnnxTensor t = OnnxTensor.createTensor(env, FloatBuffer.wrap(in), new long[]{1, in.length});
                 OrtSession.Result r = sess.run(Collections.singletonMap(inputName, t))) {
                logits = (float[][][]) r.get(0).getValue();
            }
            float[][] L = logits[0]; int T = L.length, V = L[0].length;
            JSONArray runs = new JSONArray(), tone = new JSONArray();
            int curTok = -1, curStart = 0; double curProb = 0;
            float[][] P = new float[T][];
            for (int f = 0; f < T; f++) {
                float[] p = new float[V]; P[f] = p;
                float mx = Float.NEGATIVE_INFINITY; for (int k = 0; k < V; k++) if (L[f][k] > mx) mx = L[f][k];
                double s = 0; for (int k = 0; k < V; k++) { p[k] = (float) Math.exp(L[f][k] - mx); s += p[k]; }
                int best = 0; float bp = -1; double[] tn = new double[6];
                for (int k = 0; k < V; k++) { p[k] /= s; if (p[k] > bp) { bp = p[k]; best = k; } int tk = k < toneOf.length ? toneOf[k] : 0; if (tk > 0) tn[tk] += p[k]; }
                for (int k = 1; k <= 5; k++) tone.put((int) Math.round(100 * tn[k]));
                if (best != curTok) {
                    if (curTok >= 0) runs.put(new JSONArray().put(vocab[curTok]).put(curStart).put(f).put(Math.round(100 * curProb / (f - curStart)) / 100.0));
                    curTok = best; curStart = f; curProb = 0;
                }
                curProb += bp;
            }
            if (curTok >= 0) runs.put(new JSONArray().put(vocab[curTok]).put(curStart).put(T).put(Math.round(100 * curProb / (T - curStart)) / 100.0));
            lastP = P;
            JSONObject o = new JSONObject();
            o.put("ms", samplesPerFrame / 16.0); o.put("n", T); o.put("runs", runs); o.put("tone", tone); o.put("took", System.currentTimeMillis() - t0);
            return o.toString();
        } catch (Throwable e) { Log.w("HSK", "tone model run failed: " + e); return ""; }
    }

    int frames() { return lastP == null ? 0 : lastP.length; }

    /** The syllable's own tones only: mean posterior over frames [a,b) of fin+"1".."5", normalised → [t1,t2,t3,t4,neutral], or null. */
    double[] restricted(String fin, int a, int b) {
        if (lastP == null || fin == null || fin.isEmpty()) return null;
        int[] ids = new int[5];
        for (int t = 1; t <= 5; t++) { Integer id = vocabIdx.get(fin + t); if (id == null) return null; ids[t - 1] = id; }
        a = Math.max(0, a); b = Math.min(lastP.length, b);
        if (b - a < 3) return null;
        double[] q = new double[5]; double s = 0;
        for (int f = a; f < b; f++) for (int t = 0; t < 5; t++) q[t] += lastP[f][ids[t]];
        for (int t = 0; t < 5; t++) s += q[t];
        if (s <= 0) return null;
        for (int t = 0; t < 5; t++) q[t] = Math.round(1000 * q[t] / s) / 1000.0;
        return q;
    }
}
