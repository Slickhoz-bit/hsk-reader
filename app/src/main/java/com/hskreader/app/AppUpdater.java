package com.hskreader.app;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.util.Log;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Updates the app from inside the app: downloads the newer APK that the release check found, checks that it really is
 * a newer build of this app, and hands it to Android's package installer. The user only confirms the system's
 * install prompt (and, the first time, allows HSK Reader to install updates). No browser, no Downloads folder.
 *
 * Events to the page (name "update"):
 *   dl:PCT:GOT_MB:TOTAL_MB  download progress      dlok        downloaded and verified
 *   perm                    waiting for the "install unknown apps" permission (a settings screen opened)
 *   installing              handed to the package installer (the system prompt is on screen)
 *   error:MESSAGE           something failed; the page offers the browser download as a fallback
 */
class AppUpdater {
    interface Emit { void emit(String name, String value); }

    static final int REQ_INSTALL_PERM = 12;
    private final Activity act;
    private final Emit out;
    private volatile boolean busy = false;
    private volatile File pending = null;      // downloaded + verified APK waiting to be installed

    AppUpdater(Activity act, Emit out) { this.act = act; this.out = out; }

    File apkFile() { return new File(new File(act.getCacheDir(), "update"), "HSK-Reader.apk"); }
    boolean busy() { return busy; }

    /** Version code of an APK file, or -1 if it isn't a package of this app. */
    long codeOf(File f) {
        try {
            PackageInfo pi = act.getPackageManager().getPackageArchiveInfo(f.getAbsolutePath(), 0);
            if (pi == null || !act.getPackageName().equals(pi.packageName)) return -1;
            return Build.VERSION.SDK_INT >= 28 ? pi.getLongVersionCode() : pi.versionCode;
        } catch (Exception e) { return -1; }
    }

    /** One attempt: fetch the APK into tmp; returns a description of what went wrong, or null when the file checks out. */
    private String fetchOnce(String url, File tmp, long wantCode, long wantBytes) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setInstanceFollowRedirects(true);
        c.setConnectTimeout(15000); c.setReadTimeout(30000);
        c.setRequestProperty("User-Agent", "HSKReader");
        c.setRequestProperty("Accept", "application/octet-stream");
        long total, got = 0;
        int http;
        try {
            http = c.getResponseCode();
            if (http != 200) return "HTTP " + http + " from the download server.";
            try (InputStream in = c.getInputStream(); FileOutputStream o = new FileOutputStream(tmp)) {
                total = c.getContentLengthLong();
                byte[] buf = new byte[65536];
                int n, lastPct = -1;
                while ((n = in.read(buf)) > 0) {
                    o.write(buf, 0, n); got += n;
                    int pct = total > 0 ? (int) (got * 100 / total) : -1;
                    if (pct != lastPct && pct % 2 == 0) { lastPct = pct; out.emit("update", "dl:" + pct + ":" + (got >> 20) + ":" + (total >> 20)); }
                }
                o.getFD().sync();
            }
        } finally { c.disconnect(); }
        if (total > 0 && got != total) return "The download stopped at " + (got >> 10) + " of " + (total >> 10) + " KB.";
        if (wantBytes > 0 && got != wantBytes) return "The download is " + (got >> 10) + " KB; the release says " + (wantBytes >> 10) + " KB. The release may still be publishing.";
        long code = codeOf(tmp);
        if (code <= 0) return "The downloaded file isn't a valid HSK Reader package (" + (got >> 10) + " KB" + (zipMagic(tmp) ? ", a zip" : ", not a zip") + ").";
        if (wantCode > 0 && code != wantCode) return "The download is build " + code + ", not build " + wantCode + ". The release may still be publishing; try again in a few minutes.";
        return null;
    }

    private static boolean zipMagic(File f) {
        try (java.io.FileInputStream in = new java.io.FileInputStream(f)) { byte[] b = new byte[2]; return in.read(b) == 2 && b[0] == 'P' && b[1] == 'K'; } catch (Exception e) { return false; }
    }

    /** Downloads the APK (or reuses an earlier download of the same build), verifies it, then installs. */
    void download(String url, long wantCode, long wantBytes, boolean thenInstall) {
        if (busy) return;
        busy = true;
        new Thread(() -> {
            try {
                File f = apkFile();
                if (!(f.exists() && codeOf(f) == wantCode && wantCode > 0)) {
                    File dir = f.getParentFile();
                    dir.mkdirs();
                    for (File old : dir.listFiles() == null ? new File[0] : dir.listFiles()) old.delete();
                    File tmp = new File(dir, "HSK-Reader.part");
                    String problem = fetchOnce(url, tmp, wantCode, wantBytes);
                    if (problem != null && problem.startsWith("The downloaded file isn't") && wantBytes > 0 && tmp.length() == wantBytes) {
                        // the bytes are all there; the package parser itself hiccupped (seen on the CI emulator under load) — parse again before re-downloading
                        Log.w("HSK", "apk parse retry: " + problem);
                        Thread.sleep(1500);
                        long code = codeOf(tmp);
                        if (code > 0 && (wantCode <= 0 || code == wantCode)) problem = null;
                    }
                    if (problem != null) {                       // a dropped connection or a half-published release: one more try
                        Log.w("HSK", "apk download retry: " + problem);
                        Thread.sleep(3000);
                        problem = fetchOnce(url, tmp, wantCode, wantBytes);
                    }
                    if (problem != null) throw new Exception(problem);
                    if (!tmp.renameTo(f)) throw new Exception("Couldn't save the download.");
                }
                pending = f;
                out.emit("update", "dlok");
                if (thenInstall) act.runOnUiThread(this::install);
            } catch (Exception e) {
                Log.w("HSK", "apk download failed", e);
                out.emit("update", "error:" + msg(e));
            } finally { busy = false; }
        }, "hsk-apk-download").start();
    }

    /** Hands the downloaded APK to the system installer, first asking for the install permission when needed. */
    void install() {
        File f = pending;
        if (f == null || !f.exists()) { out.emit("update", "error:Nothing has been downloaded yet."); return; }
        if (Build.VERSION.SDK_INT >= 26 && !act.getPackageManager().canRequestPackageInstalls()) {
            out.emit("update", "perm");
            try {
                act.startActivityForResult(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + act.getPackageName())), REQ_INSTALL_PERM);
            } catch (Exception e) { out.emit("update", "error:Couldn't open the settings screen: " + msg(e)); }
            return;
        }
        new Thread(() -> {
            try {
                PackageInstaller pi = act.getPackageManager().getPackageInstaller();
                PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
                p.setSize(f.length());
                int id = pi.createSession(p);
                try (PackageInstaller.Session s = pi.openSession(id)) {
                    try (InputStream in = new FileInputStream(f); OutputStream o = s.openWrite("base.apk", 0, f.length())) {
                        byte[] buf = new byte[65536]; int n;
                        while ((n = in.read(buf)) > 0) o.write(buf, 0, n);
                        s.fsync(o);
                    }
                    Intent i = new Intent(act, InstallReceiver.class).setAction(InstallReceiver.ACTION).setPackage(act.getPackageName());
                    int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? 0x02000000 /* FLAG_MUTABLE: the installer fills in its status */ : 0);
                    PendingIntent pend = PendingIntent.getBroadcast(act, id, i, flags);
                    s.commit(pend.getIntentSender());
                }
                out.emit("update", "installing");
            } catch (Exception e) {
                Log.w("HSK", "apk install failed", e);
                out.emit("update", "error:" + msg(e));
            }
        }, "hsk-apk-install").start();
    }

    /** Back from the "install unknown apps" settings screen. */
    void onActivityResult(int req) {
        if (req != REQ_INSTALL_PERM) return;
        if (Build.VERSION.SDK_INT < 26 || act.getPackageManager().canRequestPackageInstalls()) install();
        else out.emit("update", "error:Installing updates wasn't allowed. Turn on \"Allow from this source\" for HSK Reader and tap Install again.");
    }

    /** Result of the installer session (from InstallReceiver). */
    void onInstallStatus(int status, String message) {
        if (status == PackageInstaller.STATUS_SUCCESS) out.emit("update", "installed");
        else if (status == PackageInstaller.STATUS_FAILURE_ABORTED) out.emit("update", "error:Install cancelled.");
        else out.emit("update", "error:" + (message == null || message.isEmpty() ? "The installer refused the package (status " + status + ")." : message));
    }

    static String msg(Exception e) { return e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage(); }
}
