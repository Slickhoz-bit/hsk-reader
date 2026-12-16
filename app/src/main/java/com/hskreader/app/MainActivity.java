package com.hskreader.app;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Color;
import android.view.View;
import android.view.Window;
import android.view.WindowInsetsController;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Log;
import android.speech.RecognitionListener;
import android.speech.RecognitionService;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Hosts the HSK Reader page (assets/index.html) in a WebView and gives it
 * the phone's Chinese speech recognizer and text-to-speech voice
 * through a small JavaScript bridge named "Android".
 *
 * Page -> app:  Android.startListen(), stopListen(), speak(text, rate), stopSpeak(),
 *               hasRecognizer(), ttsReady(), installVoice(), copy(text), speechCheck()
 * App -> page:  window.__nativeEvent(name, value) with name one of
 *               partial, final, end, error, route, recognizer, tts, ttsready, diag
 *
 * Not every phone's default recognizer supports Chinese (Android error 12), and
 * some recognizers drop the connection (error 11). So listening tries several
 * routes in turn and remembers the one that works:
 *   0  Google's recognizer, language zh-CN
 *   1  Google's recognizer, language cmn-Hans-CN (its other name for Mandarin)
 *   2  the phone's default recognizer, zh-CN
 *   3  the phone's on-device recognizer, zh-CN (Android 12+)
 *   4  Google's voice-input dialog (available whenever the Google app is installed)
 * "Speech check" in the app's Progress tab tries routes 0-3 and reports what each one said.
 */
public class MainActivity extends Activity {

    private static final int REQ_MIC = 7;
    private static final String UPDATE_URL = "https://raw.githubusercontent.com/Slickhoz-bit/hsk-reader/release/version.json";
    private static final long CHECK_EVERY_MS = 6L * 3600 * 1000;
    private SharedPreferences prefs;
    private int builtinPage = 0;       // page version shipped inside this APK
    private boolean usingDownloaded = false;
    private volatile boolean pageReady = false;
    private volatile boolean checking = false;
    private static final int REQ_SPEECH_DIALOG = 8;
    private static final int REQ_BACKUP_SAVE = 9;
    private static final int REQ_FILE_SAVE = 11;
    private String pendingFile = null;
    private static final int REQ_BACKUP_OPEN = 10;
    private String pendingBackup = null;
    private static final int MODE_COUNT = 5;
    private static final int MODE_DIALOG = 4;

    private WebView web;
    private TextToSpeech tts;
    private volatile boolean ttsOk = false;
    private int utterance = 0;

    private SpeechRecognizer recognizer;
    private int recognizerMode = -1;              // which route the current recognizer was built for
    private int generation = 0;                   // bumps whenever a recognizer is replaced; stale callbacks are ignored
    private ComponentName googleService;          // Google's RecognitionService, if installed
    private final List<String> serviceNames = new ArrayList<>();
    private boolean dialogAvailable = false;
    private int mode = 0;                         // route being tried right now
    private int preferredMode = 0;                // first route to try next time
    private boolean listening = false;
    private boolean dialogOpen = false;
    private boolean pendingListen = false;
    private PermissionRequest pendingWebPermission = null;   // the page asked for the microphone (getUserMedia)
    private SherpaEngine sherpa;                               // on-device recognizer + forced aligner (opt-in models)
    private AppUpdater updater;                                // in-app APK update (download + package installer)
    private String latestApkUrl = "", latestApkName = "";
    private long latestApkCode = 0;
    private static final int REQ_NOTIFY = 13;
    private static final int REQ_DRIVE = 14;
    private String pendingDrive;
    private void driveLaunch(String json) { try { DriveService.start(this, json); } catch (Exception e) { emit("drive", "error:" + (e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage())); } }
    private static java.lang.ref.WeakReference<MainActivity> CURRENT = new java.lang.ref.WeakReference<>(null);
    static MainActivity current() { return CURRENT.get(); }
    void installStatus(int status, String message) { if (updater != null) updater.onInstallStatus(status, message); }
    private boolean sherpaListening = false;
    private boolean pendingDiag = false;

    // Speech check
    private boolean diagRunning = false;
    private int diagMode = -1;
    private JSONArray diagResults;
    private Runnable diagTimeout;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);

        web = new WebView(this);
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);           // localStorage keeps your progress
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);

        bridge = new Bridge();
        web.addJavascriptInterface(bridge, "Android");

        findRecognizers();
        sherpa = new SherpaEngine(getFilesDir(), this::emit);
        updater = new AppUpdater(this, this::emit);
        CURRENT = new java.lang.ref.WeakReference<>(this);
        try { Reminder.schedule(this); } catch (Exception ignored) { }
        if (useSherpaPref() && sherpa.installed(SherpaEngine.ASR_ID)) new Thread(() -> { if (sherpa.load()) emit("asr", "ready"); }, "hsk-asr-load").start();
        if (getIntent() != null && getIntent().getBooleanExtra("selftest", false)) runSelfTest(getIntent().getBooleanExtra("models", false));

        tts = new TextToSpeech(this, status -> {
            if (status == TextToSpeech.SUCCESS) {
                int r = tts.setLanguage(Locale.SIMPLIFIED_CHINESE);
                ttsOk = r != TextToSpeech.LANG_MISSING_DATA && r != TextToSpeech.LANG_NOT_SUPPORTED;
                String want = getSharedPreferences("hsk", MODE_PRIVATE).getString("voice", "");
                if (ttsOk && !want.isEmpty()) applyVoice(want);
            }
            emit("ttsready", ttsOk ? "yes" : "no");
        });
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override public void onStart(String id) { if (id == null || !id.startsWith("s:")) emit("tts", "speaking"); }
            @Override public void onDone(String id) { if (id != null && id.startsWith("s:")) synthDone(id.substring(2), true); else emit("tts", "idle"); }
            @Override public void onError(String id) { if (id != null && id.startsWith("s:")) synthDone(id.substring(2), false); else emit("tts", "idle"); }
            @Override public void onStop(String id, boolean interrupted) { if (id != null && id.startsWith("s:")) synthDone(id.substring(2), false); else emit("tts", "idle"); }
        });

        final boolean autoDiag = getIntent() != null && getIntent().getBooleanExtra("autodiag", false);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                String scheme = u.getScheme();
                if ("http".equals(scheme) || "https".equals(scheme)) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
                    return true;
                }
                return false;
            }
            @Override
            public void onPageFinished(WebView v, String url) {
                Log.i("HSK", "page loaded " + url);
                if (autoDiag) web.postDelayed(() -> { web.evaluateJavascript("location.hash='#settings'", null); beginDiag(); }, 1500);
                String open = getIntent() == null ? null : getIntent().getStringExtra("open");
                if (open != null && open.startsWith("#") && open.length() < 40) { getIntent().removeExtra("open"); web.postDelayed(() -> web.evaluateJavascript("location.hash=" + JSONObject.quote(open), null), 600); }
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(PermissionRequest request) {
                boolean audioOnly = true;
                for (String r : request.getResources()) if (!PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r)) audioOnly = false;
                if (!audioOnly) { request.deny(); return; }
                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                    request.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                } else {
                    pendingWebPermission = request;
                    requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_MIC);
                }
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest request) { if (pendingWebPermission == request) pendingWebPermission = null; }
        });
        prefs = getSharedPreferences("hsk", MODE_PRIVATE);
        builtinPage = pageVersionOf(readAsset("index.html", 4096));
        loadPage();
        if (System.currentTimeMillis() - prefs.getLong("lastCheck", 0) > CHECK_EVERY_MS) checkUpdates(false);
    }

    /* ---------------- page loading + over-the-air page updates ---------------- */

    private File pageFile() { return new File(new File(getFilesDir(), "page"), "index.html"); }

    private static int pageVersionOf(String html) {
        if (html == null) return 0;
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("name=\"hsk-page-version\" content=\"(\\d+)\"").matcher(html);
        return m.find() ? Integer.parseInt(m.group(1)) : 0;
    }

    private String readAsset(String name, int maxChars) {
        try (InputStream in = getAssets().open(name)) {
            byte[] buf = new byte[maxChars];
            int n = in.read(buf);
            return n > 0 ? new String(buf, 0, n, StandardCharsets.UTF_8) : "";
        } catch (Exception e) { return ""; }
    }

    private static String readFile(File f) {
        try (BufferedReader r = new BufferedReader(new InputStreamReader(new java.io.FileInputStream(f), StandardCharsets.UTF_8))) {
            StringBuilder sb = new StringBuilder();
            char[] buf = new char[8192];
            int n;
            while ((n = r.read(buf)) > 0) sb.append(buf, 0, n);
            return sb.toString();
        } catch (Exception e) { return null; }
    }

    private static boolean looksLikePage(String html) {
        return html != null && html.startsWith("<!DOCTYPE html>") && html.contains("</html>") && html.contains("hsk-page-version") && html.contains("window.__nativeEvent");
    }

    /** Loads the newest valid page: a downloaded one if it is newer than the built-in one, else the asset. */
    private void loadPage() {
        pageReady = false;
        int dl = prefs.getInt("pageVersion", 0);
        File f = pageFile();
        if (dl > builtinPage && f.exists()) {
            String html = readFile(f);
            if (looksLikePage(html) && pageVersionOf(html) == dl) {
                usingDownloaded = true;
                web.loadDataWithBaseURL("file:///android_asset/index.html", html, "text/html", "utf-8", null);
                // Safety net: if the downloaded page never reports in, discard it and fall back to the built-in page.
                web.postDelayed(() -> {
                    if (!pageReady && usingDownloaded) {
                        Log.w("HSK", "downloaded page did not start; reverting to built-in page");
                        f.delete();
                        prefs.edit().putInt("pageVersion", 0).apply();
                        usingDownloaded = false;
                        web.loadUrl("file:///android_asset/index.html");
                    }
                }, 12000);
                return;
            }
        }
        usingDownloaded = false;
        web.loadUrl("file:///android_asset/index.html");
    }

    private void discardDownloadedPage(String toast) {
        try { pageFile().delete(); } catch (Exception ignored) { }
        prefs.edit().putInt("pageVersion", 0).apply();
        usingDownloaded = false;
        pageReady = false;
        try { Toast.makeText(this, toast, Toast.LENGTH_LONG).show(); } catch (Exception ignored) { }
        web.loadUrl("file:///android_asset/index.html");
    }

    private int effectivePage() { return usingDownloaded ? prefs.getInt("pageVersion", 0) : builtinPage; }

    private long myVersionCode() {
        try {
            return Build.VERSION.SDK_INT >= 28 ? getPackageManager().getPackageInfo(getPackageName(), 0).getLongVersionCode()
                                                : getPackageManager().getPackageInfo(getPackageName(), 0).versionCode;
        } catch (Exception e) { return 0; }
    }

    private String myVersionName() {
        try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return "?"; }
    }

    private static String fetch(String url) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(10000); c.setReadTimeout(20000);
        c.setRequestProperty("Cache-Control", "no-cache");
        c.setRequestProperty("User-Agent", "HSKReader");
        try (InputStream in = c.getInputStream()) {
            java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
            return bo.toString("UTF-8");
        } finally { c.disconnect(); }
    }

    private void checkUpdates(boolean manual) {
        if (checking) return;
        checking = true;
        if (manual) emit("update", "checking");
        new Thread(() -> {
            try {
                JSONObject v = new JSONObject(fetch(UPDATE_URL + "?t=" + System.currentTimeMillis()));
                prefs.edit().putLong("lastCheck", System.currentTimeMillis()).apply();
                int page = v.optInt("pageVersion", 0);
                long code = v.optLong("apkVersionCode", 0);
                String apkUrl = v.optString("apkUrl", ""), name = v.optString("apkVersionName", "");
                boolean any = false;
                if (page > Math.max(builtinPage, prefs.getInt("pageVersion", 0)) && v.has("pageUrl")) {
                    String html = fetch(v.getString("pageUrl") + "?t=" + System.currentTimeMillis());
                    if (looksLikePage(html) && pageVersionOf(html) == page) {
                        File dir = new File(getFilesDir(), "page");
                        dir.mkdirs();
                        File tmp = new File(dir, "index.tmp");
                        try (FileOutputStream out = new FileOutputStream(tmp)) { out.write(html.getBytes(StandardCharsets.UTF_8)); }
                        if (tmp.renameTo(pageFile())) {
                            prefs.edit().putInt("pageVersion", page).apply();
                            emit("update", "page:" + page);
                            any = true;
                        }
                    } else emit("update", "error:The downloaded page failed its safety check, so it was not applied.");
                }
                if (code > myVersionCode() && !apkUrl.isEmpty()) {
                    latestApkUrl = apkUrl; latestApkName = name; latestApkCode = code;
                    prefs.edit().putLong("apkBytes", v.optLong("apkBytes", 0)).apply();
                    emit("update", "apk:" + name + ":" + apkUrl); any = true;
                }
                if (!any) emit("update", manual ? "none" : "quiet");
            } catch (Exception e) {
                if (manual) emit("update", "error:" + (e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage()));
            } finally { checking = false; }
        }).start();
    }

    /* ---------------- which recognizers does this phone have? ---------------- */

    private void findRecognizers() {
        PackageManager pm = getPackageManager();
        List<ResolveInfo> services = pm.queryIntentServices(new Intent(RecognitionService.SERVICE_INTERFACE), 0);
        ComponentName googleApp = null, googleTts = null;
        for (ResolveInfo ri : services) {
            if (ri.serviceInfo == null) continue;
            String pkg = ri.serviceInfo.packageName;
            serviceNames.add(pkg);
            ComponentName cn = new ComponentName(pkg, ri.serviceInfo.name);
            if ("com.google.android.googlequicksearchbox".equals(pkg)) googleApp = cn;
            else if ("com.google.android.tts".equals(pkg)) googleTts = cn;
        }
        googleService = googleApp != null ? googleApp : googleTts;
        dialogAvailable = !pm.queryIntentActivities(new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH), 0).isEmpty();
        if (googleService == null) preferredMode = 2;
    }

    private boolean hasAnyRecognizer() {
        return (sherpa != null && sherpa.ready()) || SpeechRecognizer.isRecognitionAvailable(this) || googleService != null || dialogAvailable;
    }
    /* ---- synthesize to PCM: the page checks its own tone judge against this phone's native voices (app 2.10) ---- */
    private Bridge bridge;
    private volatile String lastSynth = null;   // the self-test reads the last synth result
    private File synthFile(String id) { return new File(getCacheDir(), "synth-" + id.replaceAll("[^A-Za-z0-9_-]", "") + ".wav"); }
    private void synthDone(String id, boolean ok) {
        final File f = synthFile(id);
        new Thread(() -> {
            try {
                if (!ok || !f.exists()) throw new Exception("synthesis failed");
                byte[] all = java.nio.file.Files.readAllBytes(f.toPath());
                if (all.length < 44 || all[0] != 'R' || all[1] != 'I') throw new Exception("not a wav");
                java.nio.ByteBuffer bb = java.nio.ByteBuffer.wrap(all).order(java.nio.ByteOrder.LITTLE_ENDIAN);
                int pos = 12, ch = 1, sr = 16000, bits = 16, dataAt = -1, dataLen = 0;
                while (pos + 8 <= all.length) {
                    String tag = new String(all, pos, 4, "US-ASCII"); int len = bb.getInt(pos + 4);
                    if (tag.equals("fmt ")) { ch = bb.getShort(pos + 10); sr = bb.getInt(pos + 12); bits = bb.getShort(pos + 22); }
                    else if (tag.equals("data")) { dataAt = pos + 8; dataLen = Math.min(len, all.length - dataAt); break; }
                    pos += 8 + len + (len & 1);
                }
                if (dataAt < 0 || bits != 16) throw new Exception("unsupported wav (" + bits + " bit)");
                int frames = dataLen / (2 * ch);
                float[] mono = new float[frames];
                for (int i = 0; i < frames; i++) { int acc = 0; for (int c = 0; c < ch; c++) acc += bb.getShort(dataAt + 2 * (i * ch + c)); mono[i] = acc / (float) ch / 32768f; }
                float[] out = mono;
                if (sr != 16000) {   // linear resample to the page's 16 kHz
                    double r = sr / 16000.0; int n = (int) Math.floor(mono.length / r); out = new float[n];
                    for (int i = 0; i < n; i++) { double x = i * r; int a = (int) x; int b = Math.min(mono.length - 1, a + 1); double t = x - a; out[i] = (float) (mono[a] * (1 - t) + mono[b] * t); }
                }
                try { if (sherpa != null) sherpa.setLastPcm(out); } catch (Exception ignored) { }   // so the page can align it
                byte[] pcm = new byte[out.length * 2];
                for (int i = 0; i < out.length; i++) { int v = Math.round(Math.max(-1f, Math.min(1f, out[i])) * 32767f); pcm[2 * i] = (byte) (v & 255); pcm[2 * i + 1] = (byte) ((v >> 8) & 255); }
                JSONObject o = new JSONObject(); o.put("id", id); o.put("sr", 16000); o.put("srcSr", sr); o.put("pcm", android.util.Base64.encodeToString(pcm, android.util.Base64.NO_WRAP));
                lastSynth = "ok:" + out.length + ":" + sr;
                emit("synth", o.toString());
            } catch (Exception e) {
                lastSynth = "error:" + e.getMessage();
                try { emit("synth", new JSONObject().put("id", id).put("error", e.getMessage() == null ? "failed" : e.getMessage()).toString()); } catch (Exception ignored) { }
            } finally { f.delete(); }
        }, "hsk-synth").start();
    }

    /** CI self-test (adb shell am start ... --ez selftest true --ez models true): loads the native libraries, optionally
     *  downloads the model pack, loads the engines and aligns a synthetic two seconds of audio; one JSON line on logcat tag HSK-SELFTEST. */
    /** The activity can be recreated while the self-test runs (CI saw two results from one process); only the first instance runs it. */
    private static final java.util.concurrent.atomic.AtomicBoolean SELFTEST_STARTED = new java.util.concurrent.atomic.AtomicBoolean(false);
    private void runSelfTest(boolean withModels) {
        if (!SELFTEST_STARTED.compareAndSet(false, true)) { Log.i("HSK-SELFTEST", "already running in this process"); return; }
        new Thread(() -> {
            JSONObject o = new JSONObject();
            try {
                Log.i("HSK-SELFTEST", "begin");
                o.put("sherpaLib", SherpaEngine.libAvailable()); o.put("sherpaLibError", SherpaEngine.libError());
                try { ai.onnxruntime.OrtEnvironment.getEnvironment(); o.put("ort", true); } catch (Throwable t) { o.put("ort", false); o.put("ortError", String.valueOf(t)); }
                if (withModels) {
                    if (!sherpa.installed(SherpaEngine.ASR_ID) || !sherpa.installed(SherpaEngine.FA_ID) || !sherpa.installed(SherpaEngine.TONE_ID)) {
                        sherpa.install(new String[]{SherpaEngine.ASR_ID, SherpaEngine.FA_ID, SherpaEngine.TONE_ID});
                        Thread.sleep(500);
                        for (int i = 0; i < 1200 && sherpa.installing(); i++) Thread.sleep(500);   // up to 10 minutes
                    }
                    o.put("installed", sherpa.installed(SherpaEngine.ASR_ID) && sherpa.installed(SherpaEngine.FA_ID) && sherpa.installed(SherpaEngine.TONE_ID));
                    boolean loaded = sherpa.ready() || sherpa.load(); o.put("loaded", loaded);
                    o.put("status", new JSONObject(sherpa.status()));
                    if (loaded) {
                        int sr = 16000; float[] pcm = new float[sr * 2];
                        for (int i = 0; i < pcm.length; i++) { double t = i / (double) sr; boolean voiced = t < 0.9 || t > 1.1; double f = t < 0.9 ? 140 + 60 * t : 200 - 70 * (t - 1.1); pcm[i] = voiced ? (float) (0.3 * Math.sin(2 * Math.PI * f * t)) : 0f; }
                        sherpa.setLastPcm(pcm);
                        String al = sherpa.align("你好");
                        o.put("alignChars", al.length()); o.put("alignHasWords", al.contains("\"words\"")); o.put("alignHasTone", al.contains("\"tone\""));
                        o.put("status2", new JSONObject(sherpa.status()));
                    }
                }
                if (getIntent() != null && getIntent().getBooleanExtra("update", false)) {
                    // the in-app updater's download + verification path, against the published release
                    JSONObject v = new JSONObject(fetch(UPDATE_URL + "?t=" + System.currentTimeMillis()));
                    o.put("versionJson", v.optLong("apkVersionCode", 0));
                    final boolean[] done = {false}; final String[] last = {""};
                    AppUpdater u = new AppUpdater(this, (n, val) -> { if ("update".equals(n)) { last[0] = val; if (val.equals("dlok") || val.startsWith("error:")) done[0] = true; } });
                    u.download(v.optString("apkUrl", ""), v.optLong("apkVersionCode", 0), v.optLong("apkBytes", 0), false);
                    for (int i = 0; i < 600 && !done[0]; i++) Thread.sleep(500);
                    o.put("apkDownload", last[0]); o.put("apkCode", u.codeOf(u.apkFile())); o.put("apkBytes", u.apkFile().exists() ? u.apkFile().length() : -1); o.put("apkWant", v.optLong("apkBytes", 0));
                    long t = Reminder.nextTrigger(7, 30, System.currentTimeMillis());
                    o.put("reminderNextOk", t > System.currentTimeMillis() && t - System.currentTimeMillis() <= 24L * 3600 * 1000);
                    Reminder.set(this, true, 7, 30); o.put("reminderStatus", new JSONObject(Reminder.status(this))); Reminder.set(this, false, 7, 30);
                }
                if (getIntent() != null && getIntent().getBooleanExtra("synth", false)) {
                    // the phone's own voice as a judge-check source: synthesize two syllables and report the PCM length (not gated: the emulator may lack a Chinese voice)
                    for (int i = 0; i < 40 && !ttsOk; i++) Thread.sleep(250);
                    lastSynth = null;
                    if (ttsOk) { bridge.synthToPcm("selftest", "你好", 1.0f, 1.0f, ""); for (int i = 0; i < 60 && lastSynth == null; i++) Thread.sleep(250); }
                    o.put("synth", ttsOk ? (lastSynth == null ? "timeout" : lastSynth) : "no Chinese voice");
                }
                if (getIntent() != null && getIntent().getBooleanExtra("drive", false)) {
                    // drive mode: a three-step script through the foreground service must reach "done" (not gated on a Chinese voice: steps without one are timed instead)
                    for (int k = 0; k < 40 && !ttsOk; k++) Thread.sleep(250);
                    runOnUiThread(() -> DriveService.start(this, "{\"steps\":[{\"t\":\"say\",\"lang\":\"zh\",\"text\":\"你好\",\"item\":0},{\"t\":\"pause\",\"ms\":300,\"listen\":null,\"item\":0},{\"t\":\"say\",\"lang\":\"en\",\"text\":\"Done.\",\"item\":1}],\"rate\":1,\"title\":\"self-test\"}"));
                    String st = "timeout";
                    for (int k = 0; k < 160; k++) { Thread.sleep(250); String s = DriveService.stateJson(this); if (s != null && s.contains("\"done\":true")) { st = s; break; } }
                    o.put("drive", st); o.put("driveOk", !st.equals("timeout"));
                }
                boolean updOk = !o.has("apkDownload") || (o.optString("apkDownload").equals("dlok") && o.optLong("apkCode") == o.optLong("versionJson") && o.optBoolean("reminderNextOk"));
                o.put("ok", o.optBoolean("sherpaLib") && o.optBoolean("ort") && updOk && (!o.has("drive") || o.optBoolean("driveOk")) && (!withModels || (o.optBoolean("loaded") && o.optBoolean("alignHasWords") && o.optBoolean("alignHasTone"))));
            } catch (Throwable t) { try { o.put("ok", false); o.put("error", String.valueOf(t)); } catch (Exception ignored) { } }
            Log.i("HSK-SELFTEST", "result " + o);
            Log.i("HSK-SELFTEST", "end");
        }, "hsk-selftest").start();
    }
    private boolean useSherpaPref() { return !getSharedPreferences("hsk", MODE_PRIVATE).getBoolean("engineGoogle", false); }
    private boolean useSherpa() { return sherpa != null && sherpa.ready() && useSherpaPref(); }

    private boolean modeAvailable(int m) {
        switch (m) {
            case 0: case 1: return googleService != null;
            case 2: return SpeechRecognizer.isRecognitionAvailable(this);
            case 3: return Build.VERSION.SDK_INT >= 31 && SpeechRecognizer.isOnDeviceRecognitionAvailable(this);
            case 4: return dialogAvailable;
            default: return false;
        }
    }

    private int nextMode(int from) {
        for (int m = from + 1; m < MODE_COUNT; m++) if (modeAvailable(m)) return m;
        return -1;
    }

    private static String modeName(int m) {
        switch (m) {
            case 0: return "Google speech recognizer (zh-CN)";
            case 1: return "Google speech recognizer (cmn-Hans-CN)";
            case 2: return "phone's default speech recognizer";
            case 3: return "on-device speech recognizer";
            case 4: return "Google voice-input dialog";
            default: return "";
        }
    }

    /** A fresh recognizer for a route, or null if it can't be created. Replaces the current one. */
    private SpeechRecognizer createFor(int m, RecognitionListener l) {
        if (recognizer != null) { try { recognizer.destroy(); } catch (Exception ignored) { } recognizer = null; }
        generation++;
        SpeechRecognizer r = null;
        try {
            if (m == 3 && Build.VERSION.SDK_INT >= 31) r = SpeechRecognizer.createOnDeviceSpeechRecognizer(this);
            else if ((m == 0 || m == 1) && googleService != null) r = SpeechRecognizer.createSpeechRecognizer(this, googleService);
            else r = SpeechRecognizer.createSpeechRecognizer(this);
        } catch (Exception ignored) { }
        if (r != null) r.setRecognitionListener(l);
        recognizer = r;
        recognizerMode = r != null ? m : -1;
        return r;
    }

    private Intent requestFor(int m) {
        String lang = (m == 1) ? "cmn-Hans-CN" : "zh-CN";
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, lang);
        i.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getPackageName());
        i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5);
        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 2000L);
        if (Build.VERSION.SDK_INT >= 33) {
            i.putExtra(RecognizerIntent.EXTRA_ENABLE_FORMATTING, RecognizerIntent.FORMATTING_OPTIMIZE_QUALITY);
        }
        return i;
    }

    /** Errors that mean "this recognizer won't work for us here", so another route should be tried. */
    private static boolean isRouteFailure(int err) {
        return err == 12 || err == 13 || err == 14            // language not supported / unavailable / can't check
            || err == SpeechRecognizer.ERROR_CLIENT            // 5
            || err == 11                                       // server disconnected
            || err == SpeechRecognizer.ERROR_SERVER            // 4
            || err == 10;                                      // too many requests
    }

    /* ---------------- bridge ---------------- */

    private class Bridge {
        @JavascriptInterface public boolean hasRecognizer() { return hasAnyRecognizer(); }
        @JavascriptInterface public boolean ttsReady() { return ttsOk; }

        @JavascriptInterface public void startListen() { runOnUiThread(MainActivity.this::beginListening); }

        @JavascriptInterface public void stopListen() {
            runOnUiThread(() -> {
                if (sherpa != null && sherpa.isRunning()) { sherpa.stop(); return; }
                if (recognizer != null && listening && !dialogOpen) { try { recognizer.stopListening(); } catch (Exception ignored) { } }
                else if (!listening) emit("end", "");   // nothing was running: let the page settle
            });
        }

        /** The downloaded page failed while starting (reported by its own error handler): fall back to the built-in page. */
        @JavascriptInterface public void pageFailed(String why) {
            Log.w("HSK", "downloaded page failed: " + why);
            runOnUiThread(() -> { if (usingDownloaded) discardDownloadedPage("The downloaded content failed to start; using the built-in content."); });
        }
        /** User asked to go back to the built-in content. */
        @JavascriptInterface public void discardPage() { runOnUiThread(() -> discardDownloadedPage("Using the content built into this version.")); }

        @JavascriptInterface public void speechCheck() { runOnUiThread(MainActivity.this::beginDiag); }
        /** Android 13+: report the on-device recognizer's language packs (event "support"). */
        @JavascriptInterface public void recognitionSupport() { runOnUiThread(MainActivity.this::recognitionSupport); }
        /** Android 13+: ask the system to download the Chinese on-device pack. */
        @JavascriptInterface public void downloadModel() { runOnUiThread(MainActivity.this::downloadModel); }

        /* ---- on-device engines (sherpa-onnx) ---- */
        @JavascriptInterface public String asrStatus() { return sherpa == null ? "{}" : sherpa.status(); }
        /** Download and unpack the recognizer and aligner models (events "install"), then load them (event "asr"). */
        @JavascriptInterface public void asrInstall() {
            if (sherpa == null) return;
            new Thread(() -> {
                sherpa.install(new String[]{SherpaEngine.ASR_ID, SherpaEngine.FA_ID, SherpaEngine.TONE_ID});
                // wait for the installer thread to finish, then load
                for (int i = 0; i < 1800; i++) { try { Thread.sleep(500); } catch (InterruptedException ignored) { } if (!sherpa.status().contains("\"installing\":true")) break; }
                if (sherpa.installed(SherpaEngine.ASR_ID)) emit("asr", sherpa.load() ? "ready" : "failed");
            }, "hsk-asr-install").start();
        }
        @JavascriptInterface public void asrLoad() { if (sherpa != null) new Thread(() -> emit("asr", sherpa.load() ? "ready" : "failed"), "hsk-asr-load").start(); }
        @JavascriptInterface public void asrRemove() { if (sherpa != null) { sherpa.remove(); emit("asr", "removed"); } }
        /** Engine preference: "auto" (on-device when installed) or "google". */
        @JavascriptInterface public void asrEngine(String pref) {
            getSharedPreferences("hsk", MODE_PRIVATE).edit().putBoolean("engineGoogle", "google".equals(pref)).apply();
            if (!"google".equals(pref) && sherpa != null && !sherpa.ready() && sherpa.installed(SherpaEngine.ASR_ID)) asrLoad();
        }
        /** Forced alignment of the last on-device utterance against the text that was read (event "align"). */
        @JavascriptInterface public void align(String text) { align(text, ""); }
        /** The same, plus the ear's tone posteriors restricted to each syllable's own final (finals: JSON array in the tone model's spelling). */
        @JavascriptInterface public void align(String text, String finals) {
            if (sherpa == null) { emit("align", ""); return; }
            new Thread(() -> emit("align", sherpa.align(text, finals == null || finals.isEmpty() ? null : finals)), "hsk-align").start();
        }
        /** Whether this build returns the per-syllable ear ("align" with finals). */
        @JavascriptInterface public boolean hasEar() { return true; }

        /** A silent copy of the learner's progress, kept in the app's files (part of Android's app backup). */
        @JavascriptInterface public void persist(String json) {
            if (json == null || json.length() < 10) return;
            new Thread(() -> {
                try {
                    File dir = new File(getFilesDir(), "backup");
                    dir.mkdirs();
                    File tmp = new File(dir, "state.tmp"), dst = new File(dir, "state.json");
                    try (FileOutputStream out = new FileOutputStream(tmp)) { out.write(json.getBytes(StandardCharsets.UTF_8)); }
                    tmp.renameTo(dst);
                } catch (Exception e) { Log.w("HSK", "persist failed: " + e); }
            }).start();
        }
        @JavascriptInterface public String loadPersisted() {
            File f = new File(new File(getFilesDir(), "backup"), "state.json");
            String s = f.exists() ? readFile(f) : null;
            return s == null ? "" : s;
        }
        /** Let the learner choose where to save a backup file (Drive, Downloads, ...). */
        @JavascriptInterface public void exportBackup(String json) {
            pendingBackup = json;
            runOnUiThread(() -> {
                try {
                    Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType("application/json");
                    i.putExtra(Intent.EXTRA_TITLE, "HSK-Reader-backup-" + new java.text.SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new java.util.Date()) + ".json");
                    startActivityForResult(i, REQ_BACKUP_SAVE);
                } catch (Exception e) { emit("backup", "Couldn't open the file chooser on this phone."); }
            });
        }
        /** Save any text as a file the learner names (app 2.4+): the Speech lab export. Result on event "export". */
        @JavascriptInterface public void exportFile(String name, String mime, String text) {
            pendingFile = text;
            runOnUiThread(() -> {
                try {
                    Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType(mime == null || mime.isEmpty() ? "application/octet-stream" : mime);
                    i.putExtra(Intent.EXTRA_TITLE, name == null || name.isEmpty() ? "HSK-Reader-export.json" : name);
                    startActivityForResult(i, REQ_FILE_SAVE);
                } catch (Exception e) { emit("export", "Couldn't open the file chooser on this phone."); }
            });
        }
        @JavascriptInterface public void importBackup() {
            runOnUiThread(() -> {
                try {
                    Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType("*/*");
                    startActivityForResult(i, REQ_BACKUP_OPEN);
                } catch (Exception e) { emit("backup", "Couldn't open the file chooser on this phone."); }
            });
        }

        /** The page has started; the downloaded page is trusted. */
        @JavascriptInterface public void pageReady() { pageReady = true; }
        @JavascriptInterface public void checkUpdates() { MainActivity.this.checkUpdates(true); }
        /** Downloads the update found by the last check and opens the system installer; the page shows progress. */
        @JavascriptInterface public void installUpdate() {
            final String url = latestApkUrl; final long code = latestApkCode;
            if (url.isEmpty()) { emit("update", "error:Check for updates first."); return; }
            final long bytes = prefs.getLong("apkBytes", 0);
            runOnUiThread(() -> updater.download(url, code, bytes, true));
        }
        /** Details of the update found by the last check: {name, code, bytes, downloaded}. */
        @JavascriptInterface public String updateInfo() {
            JSONObject o = new JSONObject();
            try {
                o.put("name", latestApkName); o.put("code", latestApkCode); o.put("bytes", prefs.getLong("apkBytes", 0));
                File f = updater.apkFile(); o.put("downloaded", f.exists() && latestApkCode > 0 && updater.codeOf(f) == latestApkCode);
                o.put("busy", updater.busy());
            } catch (Exception ignored) { }
            return o.toString();
        }
        /** Daily reminder: status JSON {on,h,m,allowed,next,needsPermission}. */
        @JavascriptInterface public String reminderStatus() { return Reminder.status(MainActivity.this); }
        @JavascriptInterface public void setReminder(boolean on, int h, int m) {
            runOnUiThread(() -> {
                Reminder.set(MainActivity.this, on, h, m);
                if (on && Build.VERSION.SDK_INT >= 33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, REQ_NOTIFY);
                    return;
                }
                emit("remind", Reminder.status(MainActivity.this));
            });
        }
        /** The page keeps the reminder's text current ("12 due, 3 to say aloud"). */
        @JavascriptInterface public void setReminderText(String title, String body) { Reminder.setText(MainActivity.this, title, body); }
        /** Shows the reminder now (for checking that notifications work). */
        @JavascriptInterface public void testReminder() { runOnUiThread(() -> Reminder.show(MainActivity.this)); }
        @JavascriptInterface public String versionInfo() {
            try {
                JSONObject o = new JSONObject();
                o.put("app", myVersionName()); o.put("code", myVersionCode()); o.put("page", effectivePage());
                o.put("builtin", builtinPage); o.put("downloaded", prefs.getInt("pageVersion", 0)); o.put("usingDownloaded", usingDownloaded);
                o.put("engine", useSherpa() ? "sherpa" : "google"); o.put("sherpaLib", SherpaEngine.libAvailable()); o.put("sherpaLibError", SherpaEngine.libError());
                return o.toString();
            } catch (Exception e) { return "{}"; }
        }
        @JavascriptInterface public void restart() { runOnUiThread(() -> { pageReady = false; loadPage(); }); }
        @JavascriptInterface public void openUrl(String url) {
            if (url == null || !url.startsWith("https://")) return;
            runOnUiThread(() -> { try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception ignored) { } });
        }

        /** Is the phone itself in dark mode? */
        @JavascriptInterface public boolean systemDark() {
            return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        }

        /** The page tells us which theme it is showing, so the system bars can match. */
        @JavascriptInterface public void setDark(boolean dark) { runOnUiThread(() -> applyBars(dark)); }

        @JavascriptInterface public void speak(String text, float rate) {
            if (!ttsOk) return;
            tts.setSpeechRate(Math.max(0.5f, Math.min(1.5f, rate)));
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "u" + (++utterance));
        }

        /** One utterance in a given voice, pitch and rate (app 2.4+; perception drills vary the talker on purpose).
         *  Android copies the voice/pitch/rate into the request at speak() time, so the learner's chosen voice is restored right after. */
        @JavascriptInterface public void speakAs(String text, float rate, float pitch, String voice) {
            if (!ttsOk) return;
            String pref = getSharedPreferences("hsk", MODE_PRIVATE).getString("voice", "");
            try {
                if (voice != null && !voice.isEmpty()) applyVoice(voice);
                tts.setPitch(Math.max(0.6f, Math.min(1.6f, pitch)));
                tts.setSpeechRate(Math.max(0.5f, Math.min(1.5f, rate)));
                tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "u" + (++utterance));
            } finally {
                tts.setPitch(1.0f);
                if (voice != null && !voice.isEmpty()) applyVoice(pref);
            }
        }
        @JavascriptInterface public void stopSpeak() { if (tts != null) tts.stop(); }

        /** Synthesizes text with a voice/pitch/rate to 16 kHz PCM, delivered as a "synth" event {id, sr, pcm(base64 int16)} or {id, error}. */
        @JavascriptInterface public void synthToPcm(String id, String text, float rate, float pitch, String voice) {
            if (!ttsOk) { try { emit("synth", new JSONObject().put("id", id).put("error", "no Chinese voice").toString()); } catch (Exception ignored) { } return; }
            String pref = getSharedPreferences("hsk", MODE_PRIVATE).getString("voice", "");
            runOnUiThread(() -> {
                try {
                    if (voice != null && !voice.isEmpty()) applyVoice(voice);
                    tts.setPitch(Math.max(0.6f, Math.min(1.6f, pitch)));
                    tts.setSpeechRate(Math.max(0.5f, Math.min(1.5f, rate)));
                    File f = synthFile(id);
                    int r = tts.synthesizeToFile(text, null, f, "s:" + id);
                    if (r != TextToSpeech.SUCCESS) emit("synth", new JSONObject().put("id", id).put("error", "synthesizeToFile refused").toString());
                } catch (Exception e) {
                    try { emit("synth", new JSONObject().put("id", id).put("error", String.valueOf(e.getMessage())).toString()); } catch (Exception ignored) { }
                } finally {
                    tts.setPitch(1.0f);
                    if (voice != null && !voice.isEmpty()) applyVoice(pref);
                }
            });
        }

        /** Drive mode (app 2.12): the page's listen-and-repeat script runs in DriveService, a foreground media service (see there). */
        @JavascriptInterface public void driveStart(String json) {
            runOnUiThread(() -> {
                // the lock-screen controls ride on the service's notification, and listening in the pauses needs the microphone: ask once, then start
                List<String> need = new ArrayList<>();
                if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) need.add("android.permission.POST_NOTIFICATIONS");
                if (json != null && json.contains("\"listen\":\"") && checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) need.add(Manifest.permission.RECORD_AUDIO);
                if (!need.isEmpty()) { pendingDrive = json; requestPermissions(need.toArray(new String[0]), REQ_DRIVE); return; }
                driveLaunch(json);
            });
        }
        @JavascriptInterface public void drivePause() { DriveService.send(MainActivity.this, DriveService.ACTION_PAUSE); }
        @JavascriptInterface public void driveResume() { DriveService.send(MainActivity.this, DriveService.ACTION_RESUME); }
        @JavascriptInterface public void driveSkip() { DriveService.send(MainActivity.this, DriveService.ACTION_SKIP); }
        @JavascriptInterface public void driveRepeat() { DriveService.send(MainActivity.this, DriveService.ACTION_REPEAT); }
        @JavascriptInterface public void driveStop() { DriveService.send(MainActivity.this, DriveService.ACTION_STOP); }
        @JavascriptInterface public String driveState() { return DriveService.stateJson(MainActivity.this); }
        @JavascriptInterface public void driveClear() { DriveService.clear(MainActivity.this); }

        /** Voice picker: list Chinese voices, choose one (empty = engine default). Remembered across launches. */
        @JavascriptInterface public String voices() { return voicesJson(); }
        @JavascriptInterface public boolean setVoice(String name) {
            boolean ok = applyVoice(name);
            if (ok) getSharedPreferences("hsk", MODE_PRIVATE).edit().putString("voice", name == null ? "" : name).apply();
            return ok;
        }

        @JavascriptInterface public void installVoice() {
            runOnUiThread(() -> {
                try {
                    Intent i = new Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA);
                    i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(i);
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "Open Settings > Text-to-speech to add a Chinese voice", Toast.LENGTH_LONG).show();
                }
            });
        }

        @JavascriptInterface public void copy(String text) {
            runOnUiThread(() -> {
                ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                cm.setPrimaryClip(ClipData.newPlainText("HSK Reader", text));
                Toast.makeText(MainActivity.this, "Copied", Toast.LENGTH_SHORT).show();
            });
        }
    }

    /* ---------------- listening for a reading ---------------- */

    private boolean ensureMic(boolean forDiag) {
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) return true;
        if (forDiag) pendingDiag = true; else pendingListen = true;
        requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_MIC);
        return false;
    }

    private void beginListening() {
        if (listening || diagRunning || (sherpa != null && sherpa.isRunning())) { emit("error", "busy"); emit("end", ""); return; }
        if (!hasAnyRecognizer()) { emit("error", "unavailable"); emit("end", ""); return; }
        if (!ensureMic(false)) return;
        if (useSherpa()) {
            emit("recognizer", "on-device recognizer");
            if (!sherpa.start(true, 30)) { emit("error", "busy"); emit("end", ""); }
            return;
        }
        int m = modeAvailable(preferredMode) ? preferredMode : nextMode(-1);
        if (m < 0) { emit("error", "unavailable"); emit("end", ""); return; }
        listening = true;
        startMode(m);
    }

    private void startMode(int m) {
        mode = m;
        if (m == MODE_DIALOG) { startDialog(); return; }
        if (recognizer == null || recognizerMode != m) {
            if (createFor(m, new Listener(generation + 1)) == null) { advanceOrFail("error_create"); return; }
        }
        try {
            recognizer.startListening(requestFor(m));
        } catch (Exception e) {
            advanceOrFail("error_start");
        }
    }

    /** The current route failed: try the next one after a short pause, or report the failure. */
    private void advanceOrFail(String code) {
        final int n = nextMode(mode);
        if (n < 0) {
            listening = false;
            emit("error", code);
            emit("end", "");
            return;
        }
        if (recognizer != null) { try { recognizer.destroy(); } catch (Exception ignored) { } recognizer = null; recognizerMode = -1; generation++; }
        emit("route", modeName(n));
        web.postDelayed(() -> { if (listening) startMode(n); }, 350);
    }

    private void startDialog() {
        try {
            Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "zh-CN");
            i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, "zh-CN");
            i.putExtra(RecognizerIntent.EXTRA_PROMPT, "请读出句子  (read the sentence aloud)");
            i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
            dialogOpen = true;
            startActivityForResult(i, REQ_SPEECH_DIALOG);
        } catch (Exception e) {
            dialogOpen = false;
            listening = false;
            emit("error", "unavailable");
            emit("end", "");
        }
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == REQ_BACKUP_SAVE) {
            String json = pendingBackup; pendingBackup = null;
            if (res != RESULT_OK || data == null || data.getData() == null || json == null) { emit("backup", "Backup not saved."); return; }
            try (java.io.OutputStream out = getContentResolver().openOutputStream(data.getData(), "wt")) {
                out.write(json.getBytes(StandardCharsets.UTF_8));
                emit("backup", "Backup saved.");
            } catch (Exception e) { emit("backup", "Couldn't write the backup file: " + e.getMessage()); }
            return;
        }
        if (req == REQ_FILE_SAVE) {
            String text = pendingFile; pendingFile = null;
            if (res != RESULT_OK || data == null || data.getData() == null || text == null) { emit("export", "File not saved."); return; }
            try (java.io.OutputStream out = getContentResolver().openOutputStream(data.getData(), "wt")) {
                out.write(text.getBytes(StandardCharsets.UTF_8));
                emit("export", "File saved.");
            } catch (Exception e) { emit("export", "Couldn't write the file: " + e.getMessage()); }
            return;
        }
        if (req == AppUpdater.REQ_INSTALL_PERM) { if (updater != null) updater.onActivityResult(req); return; }
        if (req == REQ_BACKUP_OPEN) {
            if (res != RESULT_OK || data == null || data.getData() == null) return;
            try (InputStream in = getContentResolver().openInputStream(data.getData())) {
                java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
                byte[] buf = new byte[16384]; int n;
                while ((n = in.read(buf)) > 0) { bo.write(buf, 0, n); if (bo.size() > 20_000_000) throw new Exception("file too large"); }
                emit("restore", bo.toString("UTF-8"));
            } catch (Exception e) { emit("backup", "Couldn't read that file: " + e.getMessage()); }
            return;
        }
        if (req != REQ_SPEECH_DIALOG) return;
        dialogOpen = false;
        listening = false;
        String heard = "";
        if (res == RESULT_OK && data != null) {
            ArrayList<String> r = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if (r != null && !r.isEmpty() && r.get(0) != null) heard = r.get(0);
        }
        if (heard.isEmpty()) {
            emit("error", res == RESULT_CANCELED ? "cancelled" : "no_match");
        } else {
            preferredMode = MODE_DIALOG;
            emit("recognizer", modeName(MODE_DIALOG));
            emit("final", heard);
        }
        emit("end", "");
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] results) {
        if (code == REQ_NOTIFY) { emit("remind", Reminder.status(this)); return; }
        if (code == REQ_DRIVE) { String j = pendingDrive; pendingDrive = null; if (j != null) driveLaunch(j); return; }   // whatever was granted: the service copes without either
        if (code != REQ_MIC) return;
        boolean ok = results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED;
        if (ok && pendingListen) beginListening();
        if (ok && pendingDiag) beginDiag();
        if (!ok && pendingListen) { emit("error", "not_granted"); emit("end", ""); }
        if (!ok && pendingDiag) emit("diag", "{\"error\":\"Microphone permission was refused.\"}");
        if (pendingWebPermission != null) {
            try { if (ok) pendingWebPermission.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE}); else pendingWebPermission.deny(); } catch (Exception ignored) { }
            pendingWebPermission = null;
        }
        pendingListen = false;
        pendingDiag = false;
    }

    private static String first(Bundle b) {
        if (b == null) return "";
        ArrayList<String> r = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        return (r == null || r.isEmpty() || r.get(0) == null) ? "" : r.get(0);
    }

    /** All N-best strings with the recognizer's confidence for each (only the first is usually meaningful), as JSON. */
    private static String alternatives(Bundle b) {
        JSONArray out = new JSONArray();
        if (b == null) return out.toString();
        ArrayList<String> r = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        float[] c = b.getFloatArray(SpeechRecognizer.CONFIDENCE_SCORES);
        if (r != null) for (int k = 0; k < r.size(); k++) {
            if (r.get(k) == null) continue;
            JSONObject o = new JSONObject();
            try { o.put("t", r.get(k)); o.put("c", c != null && k < c.length ? Math.round(c[k] * 100) / 100.0 : JSONObject.NULL); } catch (Exception ignored) { }
            out.put(o);
        }
        return out.toString();
    }

    /** Android 13+: which languages the on-device recognizer has installed, and start a download of the Chinese pack. */
    private void recognitionSupport() {
        if (Build.VERSION.SDK_INT < 33) { emit("support", "{\"api\":false}"); return; }
        try {
            SpeechRecognizer r = SpeechRecognizer.isOnDeviceRecognitionAvailable(this) ? SpeechRecognizer.createOnDeviceSpeechRecognizer(this) : SpeechRecognizer.createSpeechRecognizer(this);
            Intent i = requestFor(0);
            r.checkRecognitionSupport(i, getMainExecutor(), new android.speech.RecognitionSupportCallback() {
                @Override public void onSupportResult(android.speech.RecognitionSupport s) {
                    JSONObject o = new JSONObject();
                    try {
                        o.put("api", true);
                        o.put("installed", new JSONArray(s.getInstalledOnDeviceLanguages()));
                        o.put("pending", new JSONArray(s.getPendingOnDeviceLanguages()));
                        o.put("supported", new JSONArray(s.getSupportedOnDeviceLanguages()));
                        o.put("online", new JSONArray(s.getOnlineLanguages()));
                    } catch (Exception ignored) { }
                    emit("support", o.toString());
                    try { r.destroy(); } catch (Exception ignored) { }
                }
                @Override public void onError(int err) { emit("support", "{\"api\":true,\"error\":" + err + "}"); try { r.destroy(); } catch (Exception ignored) { } }
            });
        } catch (Exception e) { emit("support", "{\"api\":true,\"error\":\"" + e.getClass().getSimpleName() + "\"}"); }
    }

    private void downloadModel() {
        if (Build.VERSION.SDK_INT < 33) return;
        try {
            SpeechRecognizer r = SpeechRecognizer.isOnDeviceRecognitionAvailable(this) ? SpeechRecognizer.createOnDeviceSpeechRecognizer(this) : SpeechRecognizer.createSpeechRecognizer(this);
            r.triggerModelDownload(requestFor(0));
            emit("support", "{\"api\":true,\"download\":\"started\"}");
            web.postDelayed(() -> { try { r.destroy(); } catch (Exception ignored) { } }, 30000);
        } catch (Exception e) { emit("support", "{\"api\":true,\"error\":\"" + e.getClass().getSimpleName() + "\"}"); }
    }

    private class Listener implements RecognitionListener {
        private final int gen;
        private long lastRms = 0;
        Listener(int gen) { this.gen = gen; }
        private boolean stale() { return gen != generation || !listening; }

        @Override public void onReadyForSpeech(Bundle p) { if (!stale()) emit("speech", "ready"); }
        @Override public void onBeginningOfSpeech() { if (!stale()) emit("speech", "begin"); }
        @Override public void onRmsChanged(float v) {
            long now = System.currentTimeMillis();
            if (stale() || now - lastRms < 120) return;
            lastRms = now;
            emitQuiet("rms", String.format(Locale.US, "%.1f", v));
        }
        @Override public void onBufferReceived(byte[] b) { }
        @Override public void onEndOfSpeech() { if (!stale()) emit("speech", "end"); }
        @Override public void onEvent(int t, Bundle p) { }

        @Override public void onPartialResults(Bundle b) {
            if (stale()) return;
            String t = first(b);
            if (!t.isEmpty()) emit("partial", t);
        }

        @Override public void onResults(Bundle b) {
            if (stale()) return;
            listening = false;
            preferredMode = mode;
            emit("recognizer", modeName(mode));
            emit("alts", alternatives(b));
            emit("final", first(b));
            emit("end", "");
        }

        @Override public void onError(int err) {
            if (stale()) return;
            if (isRouteFailure(err)) {
                advanceOrFail((err == 11 || err == SpeechRecognizer.ERROR_SERVER || err == 10) ? "server_" + err : "language_not_supported");
                return;
            }
            listening = false;
            String code;
            switch (err) {
                case SpeechRecognizer.ERROR_NO_MATCH:
                case SpeechRecognizer.ERROR_SPEECH_TIMEOUT: code = "no_match"; break;
                case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS: code = "not_granted"; break;
                case SpeechRecognizer.ERROR_NETWORK:
                case SpeechRecognizer.ERROR_NETWORK_TIMEOUT: code = "network"; break;
                case SpeechRecognizer.ERROR_RECOGNIZER_BUSY: code = "busy"; break;
                case SpeechRecognizer.ERROR_AUDIO: code = "audio"; break;
                default: code = "error_" + err;
            }
            emit("error", code);
            emit("end", "");
        }
    }

    /* ---------------- speech check (diagnostics) ---------------- */

    private void beginDiag() {
        if (listening || diagRunning) return;
        if (!ensureMic(true)) return;
        diagRunning = true;
        diagResults = new JSONArray();
        diagMode = -1;
        diagNext();
    }

    private void diagNext() {
        if (diagTimeout != null) { web.removeCallbacks(diagTimeout); diagTimeout = null; }
        int next = nextMode(diagMode);
        if (next == MODE_DIALOG) next = -1;        // the dialog can't be tested silently
        if (next < 0) { finishDiag(); return; }
        final int m = next;
        diagMode = m;
        final int gen = generation + 1;
        if (createFor(m, new DiagListener(gen)) == null) { diagRecord(m, false, "could not create"); diagNext(); return; }
        try {
            recognizer.startListening(requestFor(m));
        } catch (Exception e) {
            diagRecord(m, false, "exception on start");
            diagNext();
            return;
        }
        diagTimeout = () -> { if (diagRunning && diagMode == m && gen == generation) { diagRecord(m, false, "no answer in 8 s"); diagAdvance(); } };
        web.postDelayed(diagTimeout, 8000);
    }

    private void diagAdvance() {
        if (recognizer != null) { try { recognizer.cancel(); recognizer.destroy(); } catch (Exception ignored) { } recognizer = null; recognizerMode = -1; generation++; }
        web.postDelayed(this::diagNext, 400);
    }

    private void diagRecord(int m, boolean ok, String detail) {
        try {
            JSONObject o = new JSONObject();
            o.put("route", modeName(m));
            o.put("mode", m);
            o.put("ok", ok);
            o.put("detail", detail);
            diagResults.put(o);
        } catch (Exception ignored) { }
    }

    private void finishDiag() {
        diagRunning = false;
        // Use the first route that worked for real readings from now on.
        for (int k = 0; k < diagResults.length(); k++) {
            JSONObject r = diagResults.optJSONObject(k);
            if (r != null && r.optBoolean("ok")) { preferredMode = r.optInt("mode", preferredMode); break; }
        }
        try {
            JSONObject o = new JSONObject();
            o.put("device", Build.MANUFACTURER + " " + Build.MODEL + ", Android " + Build.VERSION.RELEASE + " (API " + Build.VERSION.SDK_INT + ")");
            o.put("app", myVersionName());
            o.put("services", new JSONArray(serviceNames));
            o.put("google", googleService != null ? googleService.getPackageName() : "none");
            o.put("dialog", dialogAvailable);
            o.put("onDevice", modeAvailable(3));
            o.put("results", diagResults);
            emit("diag", o.toString());
        } catch (Exception e) {
            emit("diag", "{\"error\":\"could not build report\"}");
        }
    }

    private class DiagListener implements RecognitionListener {
        private final int gen;
        private boolean done = false;
        DiagListener(int gen) { this.gen = gen; }
        private boolean live() { return diagRunning && gen == generation && !done; }
        private void finish(boolean ok, String detail) { if (!live()) return; done = true; diagRecord(diagMode, ok, detail); diagAdvance(); }

        @Override public void onReadyForSpeech(Bundle p) { finish(true, "ready to listen"); }
        @Override public void onBeginningOfSpeech() { finish(true, "heard speech"); }
        @Override public void onPartialResults(Bundle b) { finish(true, "returned text"); }
        @Override public void onResults(Bundle b) { finish(true, "returned text"); }
        @Override public void onError(int err) {
            if (err == SpeechRecognizer.ERROR_NO_MATCH || err == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) finish(true, "listened (no speech yet)");
            else finish(false, "error " + err + (err == 12 ? " language not supported" : err == 13 ? " language unavailable" : err == 11 ? " server disconnected" : err == 5 ? " client error" : err == 9 ? " no mic permission" : err == 2 ? " network" : err == 4 ? " server error" : err == 8 ? " busy" : ""));
        }
        @Override public void onRmsChanged(float v) { }
        @Override public void onBufferReceived(byte[] b) { }
        @Override public void onEndOfSpeech() { }
        @Override public void onEvent(int t, Bundle p) { }
    }

    /* ---------------- theme ---------------- */

    /** Chinese voices the engine offers, as JSON for the page's voice picker. */
    private String voicesJson() {
        JSONArray a = new JSONArray();
        try {
            if (tts != null && ttsOk) {
                java.util.Set<Voice> vs = tts.getVoices();
                Voice cur = tts.getVoice();
                if (vs != null) for (Voice v : vs) {
                    Locale l = v.getLocale();
                    if (l == null || !"zh".equals(l.getLanguage())) continue;
                    JSONObject o = new JSONObject();
                    o.put("name", v.getName());
                    o.put("locale", l.toString());
                    o.put("quality", v.getQuality());
                    o.put("network", v.isNetworkConnectionRequired());
                    o.put("current", cur != null && cur.getName().equals(v.getName()));
                    a.put(o);
                }
            }
        } catch (Exception e) { Log.w("HSK", "voices " + e); }
        return a.toString();
    }
    private boolean applyVoice(String name) {
        try {
            if (tts == null || !ttsOk) return false;
            if (name == null || name.isEmpty()) { tts.setLanguage(Locale.SIMPLIFIED_CHINESE); return true; }
            for (Voice v : tts.getVoices()) if (name.equals(v.getName())) { return tts.setVoice(v) == TextToSpeech.SUCCESS; }
        } catch (Exception e) { Log.w("HSK", "setVoice " + e); }
        return false;
    }
    private void applyBars(boolean dark) {
        Window w = getWindow();
        w.setStatusBarColor(dark ? Color.parseColor("#3a1412") : Color.parseColor("#9e1d16"));
        w.setNavigationBarColor(dark ? Color.parseColor("#141113") : Color.WHITE);
        if (web != null) web.setBackgroundColor(dark ? Color.parseColor("#141113") : Color.WHITE);
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = w.getInsetsController();
            if (c != null) {
                // Status bar is always red, so always light icons there; navigation bar icons follow the theme.
                c.setSystemBarsAppearance(0, WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS);
                c.setSystemBarsAppearance(dark ? 0 : WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS, WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
            }
        } else {
            View d = w.getDecorView();
            int f = d.getSystemUiVisibility() & ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            f = dark ? (f & ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR) : (f | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
            d.setSystemUiVisibility(f);
        }
    }

    @Override
    public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        emit("dark", (c.uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES ? "yes" : "no");
    }

    /* ---------------- helpers + lifecycle ---------------- */

    /** Like emit, but not logged (for frequent events such as microphone level). */
    private void emitQuiet(String name, String value) {
        final String js = "window.__nativeEvent&&window.__nativeEvent(" + JSONObject.quote(name) + "," + JSONObject.quote(value) + ")";
        runOnUiThread(() -> { if (web != null) web.evaluateJavascript(js, null); });
    }

    void emitDrive(String value) { emit("drive", value); }
    private void emit(String name, String value) {
        Log.i("HSK", name + " " + value);
        final String js = "window.__nativeEvent&&window.__nativeEvent(" + JSONObject.quote(name) + "," + JSONObject.quote(value) + ")";
        runOnUiThread(() -> { if (web != null) web.evaluateJavascript(js, null); });
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        String open = intent == null ? null : intent.getStringExtra("open");
        if (open != null && open.startsWith("#") && open.length() < 40 && web != null) web.evaluateJavascript("location.hash=" + JSONObject.quote(open), null);
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (tts != null) tts.stop();
        if (diagRunning) { diagRunning = false; if (diagTimeout != null) web.removeCallbacks(diagTimeout); if (recognizer != null) { try { recognizer.cancel(); } catch (Exception ignored) { } } emit("diag", "{\"error\":\"Speech check was interrupted. Run it again.\"}"); }
        if (recognizer != null && listening && !dialogOpen) { try { recognizer.cancel(); } catch (Exception ignored) { } listening = false; emit("end", ""); }
    }

    @Override
    protected void onStop() {
        super.onStop();
        // Ask the page to flush its state into the app's backup copy before we go to the background.
        if (web != null) web.evaluateJavascript("try{window.__flush&&window.__flush()}catch(e){}", null);
    }

    @Override
    protected void onDestroy() {
        if (recognizer != null) recognizer.destroy();
        if (tts != null) tts.shutdown();
        if (web != null) web.destroy();
        super.onDestroy();
    }
}
