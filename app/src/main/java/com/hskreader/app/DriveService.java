package com.hskreader.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.media.MediaMetadata;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Drive mode (app 2.12): runs a listen-and-repeat script the page built — "say" steps in Chinese or English, "pause" steps
 * where the learner speaks (optionally heard by the phone's recognizer) — as a foreground media service, so it keeps going
 * with the screen off and pause / repeat / skip work from the lock-screen notification and the car's or headset's buttons.
 * Progress goes to the page as "drive" events (step:i · heard:i:text · state:paused|running · done · stopped · error:msg);
 * the outcome is also kept in preferences so a page that loads later can credit the session.
 */
public class DriveService extends Service {
    static final String CHANNEL = "drive";
    static final int NOTIFY_ID = 2;
    static final String ACTION_START = "com.hskreader.app.DRIVE_START", ACTION_TOGGLE = "com.hskreader.app.DRIVE_TOGGLE", ACTION_PAUSE = "com.hskreader.app.DRIVE_PAUSE", ACTION_RESUME = "com.hskreader.app.DRIVE_RESUME",
            ACTION_SKIP = "com.hskreader.app.DRIVE_SKIP", ACTION_REPEAT = "com.hskreader.app.DRIVE_REPEAT", ACTION_STOP = "com.hskreader.app.DRIVE_STOP";
    static final String PREFS = "drive";
    static volatile DriveService INSTANCE;

    static class Step { String t, lang, text, listen; int ms, item; }

    private final List<Step> steps = new ArrayList<>();
    private int[] itemStart = new int[0];
    private float rate = 0.9f;
    private String title = "HSK Reader";
    private int i = 0, gen = 0;
    private boolean running, paused, pausedByFocus, done;
    private long t0;
    private final JSONArray heard = new JSONArray();

    private TextToSpeech tts;
    private boolean ttsReady, ttsOk, enOk;
    private String zhVoice = "";
    private SpeechRecognizer rec;
    private boolean recBusy, muted;
    private MediaSession session;
    private AudioManager am;
    private AudioFocusRequest focus;
    private PowerManager.WakeLock wl;
    private NotificationManager nm;
    private final Handler h = new Handler(Looper.getMainLooper());
    private Runnable pendingStart;

    /* ---------- entry points for the activity bridge ---------- */
    static void start(Context ctx, String scriptJson) {
        Intent i = new Intent(ctx, DriveService.class).setAction(ACTION_START).putExtra("script", scriptJson);
        if (Build.VERSION.SDK_INT >= 26) ctx.startForegroundService(i); else ctx.startService(i);
    }
    static void send(Context ctx, String action) {
        DriveService s = INSTANCE;
        if (s != null) { s.h.post(() -> s.handle(action)); return; }
        try { ctx.startService(new Intent(ctx, DriveService.class).setAction(action)); } catch (Exception ignored) { }
    }
    /** The session as the page needs it: live while running, else what the last session left behind (null when nothing). */
    static String stateJson(Context ctx) {
        DriveService s = INSTANCE;
        try {
            if (s != null && s.running) return s.snapshot(true).toString();
            String saved = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("last", "");
            return saved.isEmpty() ? "null" : saved;
        } catch (Exception e) { return "null"; }
    }
    static void clear(Context ctx) { ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().remove("last").apply(); }

    private JSONObject snapshot(boolean live) throws Exception {
        return new JSONObject().put("running", live && running).put("paused", paused).put("i", i).put("n", steps.size()).put("t0", t0).put("done", done).put("heard", heard);
    }

    /* ---------- lifecycle ---------- */
    @Override public void onCreate() {
        super.onCreate();
        INSTANCE = this;
        am = (AudioManager) getSystemService(AUDIO_SERVICE);
        nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CHANNEL) == null) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "Driving session", NotificationManager.IMPORTANCE_LOW);
            ch.setDescription("Controls for the hands-free listen-and-repeat session");
            ch.setShowBadge(false);
            nm.createNotificationChannel(ch);
        }
        session = new MediaSession(this, "HSKDrive");
        session.setCallback(new MediaSession.Callback() {
            @Override public void onPlay() { resume(); }
            @Override public void onPause() { pause(false); }
            @Override public void onSkipToNext() { skip(); }
            @Override public void onSkipToPrevious() { repeat(); }
            @Override public void onStop() { finish(true); }
        });
        tts = new TextToSpeech(this, status -> {
            ttsReady = true;
            if (status == TextToSpeech.SUCCESS) {
                int r = tts.setLanguage(Locale.SIMPLIFIED_CHINESE);
                ttsOk = r != TextToSpeech.LANG_MISSING_DATA && r != TextToSpeech.LANG_NOT_SUPPORTED;
                int e = tts.isLanguageAvailable(Locale.US);
                enOk = e != TextToSpeech.LANG_MISSING_DATA && e != TextToSpeech.LANG_NOT_SUPPORTED;
                zhVoice = getSharedPreferences("hsk", MODE_PRIVATE).getString("voice", "");
                try { tts.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build()); } catch (Exception ignored) { }
            }
            h.post(() -> { if (pendingStart != null) { Runnable p = pendingStart; pendingStart = null; p.run(); } });
        });
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override public void onStart(String id) { }
            @Override public void onDone(String id) { h.post(() -> spoken(id)); }
            @Override public void onError(String id) { h.post(() -> spoken(id)); }
            @Override public void onStop(String id, boolean interrupted) { }
        });
    }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent == null ? null : intent.getAction();
        if (ACTION_START.equals(action)) {
            String json = intent.getStringExtra("script");
            Notification n = notification("Starting…", true);
            try {
                if (Build.VERSION.SDK_INT >= 29) startForeground(NOTIFY_ID, n, foregroundTypes(json)); else startForeground(NOTIFY_ID, n);
            } catch (Exception e) { Log.w("HSK", "drive foreground " + e); startForeground(NOTIFY_ID, n); }
            begin(json);
        } else if (action != null) handle(action);
        return START_NOT_STICKY;
    }
    private int foregroundTypes(String json) {
        int t = ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK;
        boolean mic = json != null && json.contains("\"listen\":\"") && checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED;
        if (mic && Build.VERSION.SDK_INT >= 30) t |= ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE;
        return t;
    }

    @Override public void onDestroy() {
        running = false;
        try { if (tts != null) tts.shutdown(); } catch (Exception ignored) { }
        try { if (rec != null) rec.destroy(); } catch (Exception ignored) { }
        unmute();
        try { session.setActive(false); session.release(); } catch (Exception ignored) { }
        releaseFocus();
        if (wl != null && wl.isHeld()) wl.release();
        if (INSTANCE == this) INSTANCE = null;
        super.onDestroy();
    }
    @Override public IBinder onBind(Intent intent) { return null; }

    /* ---------- the script ---------- */
    private void begin(String json) {
        try {
            JSONObject o = new JSONObject(json);
            JSONArray a = o.getJSONArray("steps");
            steps.clear();
            for (int k = 0; k < a.length(); k++) {
                JSONObject s = a.getJSONObject(k);
                Step st = new Step();
                st.t = s.optString("t", "say"); st.lang = s.optString("lang", "zh"); st.text = s.optString("text", "");
                st.listen = s.isNull("listen") ? null : s.optString("listen", null); st.ms = s.optInt("ms", 2500); st.item = s.optInt("item", 0);
                steps.add(st);
            }
            rate = (float) o.optDouble("rate", 0.9);
            title = o.optString("title", "HSK Reader");
            int items = 0; for (Step s : steps) items = Math.max(items, s.item + 1);
            itemStart = new int[items + 1];
            java.util.Arrays.fill(itemStart, steps.size());
            for (int k = steps.size() - 1; k >= 0; k--) itemStart[steps.get(k).item] = k;
            itemStart[items] = steps.size();
        } catch (Exception e) { emit("error:bad script"); stopSelf(); return; }
        if (steps.isEmpty()) { emit("error:empty script"); stopSelf(); return; }
        i = 0; gen++; running = true; paused = false; done = false; t0 = System.currentTimeMillis();
        while (heard.length() > 0) heard.remove(heard.length() - 1);
        clear(this);
        try {
            PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
            wl = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "hsk:drive");
            wl.acquire(2 * 60 * 60 * 1000L);
        } catch (Exception ignored) { }
        requestFocus();
        session.setActive(true);
        playbackState(PlaybackState.STATE_PLAYING);
        emit("state:running");
        if (ttsReady) runStep(); else pendingStart = this::runStep;
        h.postDelayed(() -> { if (pendingStart != null) { pendingStart = null; runStep(); } }, 8000);
    }

    private Step cur() { return i >= 0 && i < steps.size() ? steps.get(i) : null; }
    private int itemOf(int k) { Step s = k < steps.size() && k >= 0 ? steps.get(k) : null; return s == null ? itemStart.length - 1 : s.item; }

    private void runStep() {
        if (!running || paused) return;
        Step s = cur();
        if (s == null) { finish(false); return; }
        final int g = ++gen;
        emit("step:" + i);
        updateNotification();
        if ("pause".equals(s.t)) {
            if (s.listen != null && canListen()) listen(s, g);
            else h.postDelayed(() -> advance(g), s.ms);
            return;
        }
        if (!ttsOk || ("en".equals(s.lang) && !enOk)) { h.postDelayed(() -> advance(g), Math.min(estimateMs(s), 2500)); return; }
        try {
            if ("en".equals(s.lang)) { tts.setLanguage(Locale.US); tts.setSpeechRate(1.0f); }
            else { if (!applyVoice(zhVoice)) tts.setLanguage(Locale.SIMPLIFIED_CHINESE); tts.setSpeechRate(Math.max(0.5f, Math.min(1.5f, rate))); }
            int r = tts.speak(s.text, TextToSpeech.QUEUE_FLUSH, null, "d" + g);
            if (r != TextToSpeech.SUCCESS) h.postDelayed(() -> advance(g), estimateMs(s));
            else h.postDelayed(() -> advance(g), estimateMs(s) + 6000);   // a voice that never reports back must not stall the session
        } catch (Exception e) { h.postDelayed(() -> advance(g), estimateMs(s)); }
    }
    private void spoken(String id) {
        if (id == null || !id.startsWith("d")) return;
        int g; try { g = Integer.parseInt(id.substring(1)); } catch (Exception e) { return; }
        h.postDelayed(() -> advance(g), 250);
    }
    private void advance(int g) {
        if (g != gen || !running || paused) return;
        h.removeCallbacksAndMessages(null);
        i++;
        runStep();
    }
    private int estimateMs(Step s) {
        if ("en".equals(s.lang)) return 500 + 70 * s.text.length();
        int cjk = 0; for (int k = 0; k < s.text.length(); k++) { char c = s.text.charAt(k); if (c >= 0x4E00 && c <= 0x9FFF) cjk++; }
        return (int) ((600 + 380 * cjk) / Math.max(0.5f, rate));
    }
    private boolean applyVoice(String name) {
        try {
            if (name == null || name.isEmpty()) return false;
            for (Voice v : tts.getVoices()) if (name.equals(v.getName())) return tts.setVoice(v) == TextToSpeech.SUCCESS;
        } catch (Exception ignored) { }
        return false;
    }

    /* ---------- listening in a pause ---------- */
    private boolean canListen() {
        return checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED && SpeechRecognizer.isRecognitionAvailable(this);
    }
    private void listen(Step s, int g) {
        try {
            if (rec == null) rec = SpeechRecognizer.createSpeechRecognizer(this);
            final StringBuilder best = new StringBuilder();
            rec.setRecognitionListener(new RecognitionListener() {
                @Override public void onReadyForSpeech(Bundle b) { }
                @Override public void onBeginningOfSpeech() { }
                @Override public void onRmsChanged(float v) { }
                @Override public void onBufferReceived(byte[] b) { }
                @Override public void onEndOfSpeech() { }
                @Override public void onError(int e) { h.post(() -> heardText(g, s, best.toString())); }
                @Override public void onResults(Bundle b) { List<String> r = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION); h.post(() -> heardText(g, s, r != null && !r.isEmpty() ? r.get(0) : best.toString())); }
                @Override public void onPartialResults(Bundle b) { List<String> r = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION); if (r != null && !r.isEmpty()) { best.setLength(0); best.append(r.get(0)); } }
                @Override public void onEvent(int t, Bundle b) { }
            });
            Intent in = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            in.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            in.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "zh-CN");
            in.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, "zh-CN");
            in.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getPackageName());
            in.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
            in.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 3);
            in.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 1200L);
            mute();   // the recognizer's start/stop chimes would cut into every pause
            recBusy = true;
            rec.startListening(in);
            h.postDelayed(() -> { if (g == gen && recBusy) { try { rec.stopListening(); } catch (Exception ignored) { } } }, s.ms + 1500);
            h.postDelayed(() -> { if (g == gen && recBusy) heardText(g, s, best.toString()); }, s.ms + 4000);
        } catch (Exception e) {
            recBusy = false; unmute();
            h.postDelayed(() -> advance(g), s.ms);
        }
    }
    private void heardText(int g, Step s, String text) {
        if (!recBusy && g != gen) return;
        recBusy = false;
        unmute();
        if (g != gen) return;
        try { if (text != null && !text.trim().isEmpty()) { heard.put(new JSONObject().put("i", i).put("text", text)); emit("heard:" + i + ":" + text); } } catch (Exception ignored) { }
        h.postDelayed(() -> advance(g), 400);
    }
    private void cancelListen() {
        recBusy = false;
        try { if (rec != null) rec.cancel(); } catch (Exception ignored) { }
        unmute();
    }
    private void mute() { if (muted) return; try { am.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_MUTE, 0); muted = true; } catch (Exception ignored) { } }
    private void unmute() { if (!muted) return; try { am.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_UNMUTE, 0); } catch (Exception ignored) { } muted = false; }

    /* ---------- controls ---------- */
    void handle(String action) {
        if (ACTION_TOGGLE.equals(action)) { if (paused) resume(); else pause(false); }
        else if (ACTION_PAUSE.equals(action)) pause(false);
        else if (ACTION_RESUME.equals(action)) resume();
        else if (ACTION_SKIP.equals(action)) skip();
        else if (ACTION_REPEAT.equals(action)) repeat();
        else if (ACTION_STOP.equals(action)) finish(true);
    }
    private void interrupt() { gen++; h.removeCallbacksAndMessages(null); try { tts.stop(); } catch (Exception ignored) { } cancelListen(); }
    private void pause(boolean byFocus) {
        if (!running || paused) return;
        interrupt();
        paused = true; pausedByFocus = byFocus;
        playbackState(PlaybackState.STATE_PAUSED);
        emit("state:paused");
        updateNotification();
    }
    private void resume() {
        if (!running || !paused) return;
        paused = false; pausedByFocus = false;
        requestFocus();
        playbackState(PlaybackState.STATE_PLAYING);
        emit("state:running");
        i = itemStart[Math.min(itemOf(i), itemStart.length - 1)];   // a resumed item starts over, so the learner hears the prompt again
        runStep();
    }
    private void skip() {
        if (!running) return;
        interrupt();
        int it = itemOf(i);
        i = it + 1 < itemStart.length ? itemStart[it + 1] : steps.size();
        if (paused) { emit("step:" + i); updateNotification(); } else runStep();
    }
    private void repeat() {
        if (!running) return;
        interrupt();
        Step s = cur();
        int it = s == null ? Math.max(0, itemStart.length - 2) : s.item;
        // at the very start of an item, "previous" goes back one item, like a track button
        if (s != null && i == itemStart[it] && it > 0) it--;
        i = itemStart[Math.min(it, itemStart.length - 1)];
        if (paused) { emit("step:" + i); updateNotification(); } else runStep();
    }
    private void finish(boolean stopped) {
        if (!running) return;
        interrupt();
        running = false; done = !stopped;
        try { getSharedPreferences(PREFS, MODE_PRIVATE).edit().putString("last", snapshot(false).toString()).apply(); } catch (Exception ignored) { }
        emit(stopped ? "stopped" : "done");
        playbackState(PlaybackState.STATE_STOPPED);
        try { session.setActive(false); } catch (Exception ignored) { }
        releaseFocus();
        if (wl != null && wl.isHeld()) wl.release();
        if (Build.VERSION.SDK_INT >= 24) stopForeground(STOP_FOREGROUND_REMOVE); else stopForeground(true);
        stopSelf();
    }

    /* ---------- audio focus: a phone call or another player pauses the session; it resumes when the sound comes back ---------- */
    private final AudioManager.OnAudioFocusChangeListener focusListener = change -> {
        if (change == AudioManager.AUDIOFOCUS_LOSS || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK) { if (running && !paused) pause(true); }
        else if (change == AudioManager.AUDIOFOCUS_GAIN && running && paused && pausedByFocus) resume();
    };
    private void requestFocus() {
        try {
            if (Build.VERSION.SDK_INT >= 26) {
                if (focus == null) focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                        .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                        .setOnAudioFocusChangeListener(focusListener, h).build();
                am.requestAudioFocus(focus);
            } else am.requestAudioFocus(focusListener, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN);
        } catch (Exception ignored) { }
    }
    private void releaseFocus() {
        try { if (Build.VERSION.SDK_INT >= 26) { if (focus != null) am.abandonAudioFocusRequest(focus); } else am.abandonAudioFocus(focusListener); } catch (Exception ignored) { }
    }

    /* ---------- media session + notification ---------- */
    private void playbackState(int state) {
        try {
            long actions = PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_PLAY_PAUSE | PlaybackState.ACTION_SKIP_TO_NEXT | PlaybackState.ACTION_SKIP_TO_PREVIOUS | PlaybackState.ACTION_STOP;
            session.setPlaybackState(new PlaybackState.Builder().setActions(actions).setState(state, PlaybackState.PLAYBACK_POSITION_UNKNOWN, 1.0f).build());
        } catch (Exception ignored) { }
    }
    private String phraseNow() {
        Step s = cur();
        if (s == null) return "Finishing";
        int it = s.item;
        for (int k = itemStart[it]; k < steps.size() && steps.get(k).item == it; k++) { Step x = steps.get(k); if ("say".equals(x.t) && "zh".equals(x.lang)) return x.text; }
        return s.text == null ? "" : s.text;
    }
    private void updateNotification() {
        String phrase = phraseNow();
        try { session.setMetadata(new MediaMetadata.Builder().putString(MediaMetadata.METADATA_KEY_TITLE, phrase).putString(MediaMetadata.METADATA_KEY_ARTIST, title).build()); } catch (Exception ignored) { }
        try { nm.notify(NOTIFY_ID, notification(phrase, !paused)); } catch (Exception ignored) { }
    }
    private PendingIntent action(String a, int code) {
        Intent i = new Intent(this, DriveService.class).setAction(a);
        return PendingIntent.getService(this, code, i, PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));
    }
    private Notification notification(String text, boolean playing) {
        Intent open = new Intent(this, MainActivity.class).putExtra("open", "#drive").addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent tap = PendingIntent.getActivity(this, 20, open, PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CHANNEL) : new Notification.Builder(this);
        b.setSmallIcon(R.drawable.ic_notify).setContentTitle(title).setContentText(text).setContentIntent(tap).setOngoing(playing).setOnlyAlertOnce(true).setVisibility(Notification.VISIBILITY_PUBLIC)
         .addAction(new Notification.Action.Builder(android.R.drawable.ic_media_previous, "Repeat", action(ACTION_REPEAT, 21)).build())
         .addAction(new Notification.Action.Builder(playing ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play, playing ? "Pause" : "Resume", action(ACTION_TOGGLE, 22)).build())
         .addAction(new Notification.Action.Builder(android.R.drawable.ic_media_next, "Skip", action(ACTION_SKIP, 23)).build())
         .addAction(new Notification.Action.Builder(android.R.drawable.ic_menu_close_clear_cancel, "Stop", action(ACTION_STOP, 24)).build());
        try { b.setStyle(new Notification.MediaStyle().setMediaSession(session.getSessionToken()).setShowActionsInCompactView(0, 1, 2)); } catch (Exception ignored) { }
        return b.build();
    }

    private void emit(String val) {
        Log.i("HSK", "drive " + val);
        MainActivity a = MainActivity.current();
        if (a != null) a.emitDrive(val);
    }
}
