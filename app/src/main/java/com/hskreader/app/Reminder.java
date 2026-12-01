package com.hskreader.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;

import org.json.JSONObject;

import java.util.Calendar;

/**
 * A daily study reminder: one inexact alarm a day (no exact-alarm permission needed, survives Doze), a notification
 * whose text the page keeps current ("12 due, 3 to say aloud"), and a tap that opens Today's session.
 * Settings live in the "hsk" preferences: remindOn, remindH, remindM, remindTitle, remindBody.
 */
class Reminder {
    static final String CHANNEL = "reminders";
    static final String ACTION = "com.hskreader.app.REMIND";
    static final int NOTIFY_ID = 1;

    static SharedPreferences prefs(Context ctx) { return ctx.getSharedPreferences("hsk", Context.MODE_PRIVATE); }

    static boolean allowed(Context ctx) {
        if (Build.VERSION.SDK_INT >= 33 && ctx.checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) return false;
        try { return ((NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE)).areNotificationsEnabled(); } catch (Exception e) { return true; }
    }

    /** The next time the reminder should fire: today at h:m if that's still ahead, else tomorrow. */
    static long nextTrigger(int h, int m, long now) {
        Calendar c = Calendar.getInstance();
        c.setTimeInMillis(now);
        c.set(Calendar.HOUR_OF_DAY, h); c.set(Calendar.MINUTE, m); c.set(Calendar.SECOND, 0); c.set(Calendar.MILLISECOND, 0);
        if (c.getTimeInMillis() <= now + 60_000) c.add(Calendar.DAY_OF_YEAR, 1);
        return c.getTimeInMillis();
    }

    private static PendingIntent alarmIntent(Context ctx) {
        Intent i = new Intent(ctx, ReminderReceiver.class).setAction(ACTION);
        return PendingIntent.getBroadcast(ctx, 1, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** (Re)schedules the next alarm from the saved settings; cancels it when the reminder is off. */
    static long schedule(Context ctx) {
        SharedPreferences p = prefs(ctx);
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        PendingIntent pi = alarmIntent(ctx);
        if (!p.getBoolean("remindOn", false)) { am.cancel(pi); p.edit().remove("remindNext").apply(); return 0; }
        long at = nextTrigger(p.getInt("remindH", 19), p.getInt("remindM", 30), System.currentTimeMillis());
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        p.edit().putLong("remindNext", at).apply();
        return at;
    }

    static void set(Context ctx, boolean on, int h, int m) {
        prefs(ctx).edit().putBoolean("remindOn", on).putInt("remindH", Math.max(0, Math.min(23, h))).putInt("remindM", Math.max(0, Math.min(59, m))).apply();
        schedule(ctx);
    }

    static void setText(Context ctx, String title, String body) {
        prefs(ctx).edit().putString("remindTitle", title == null ? "" : title).putString("remindBody", body == null ? "" : body).apply();
    }

    static String status(Context ctx) {
        SharedPreferences p = prefs(ctx);
        JSONObject o = new JSONObject();
        try {
            o.put("on", p.getBoolean("remindOn", false)); o.put("h", p.getInt("remindH", 19)); o.put("m", p.getInt("remindM", 30));
            o.put("allowed", allowed(ctx)); o.put("next", p.getLong("remindNext", 0));
            o.put("needsPermission", Build.VERSION.SDK_INT >= 33 && ctx.checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED);
        } catch (Exception ignored) { }
        return o.toString();
    }

    static void ensureChannel(Context ctx) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm.getNotificationChannel(CHANNEL) != null) return;
        NotificationChannel ch = new NotificationChannel(CHANNEL, "Daily study reminder", NotificationManager.IMPORTANCE_DEFAULT);
        ch.setDescription("One reminder a day at the time you choose, with today's deck size.");
        nm.createNotificationChannel(ch);
    }

    /** Shows the reminder with the text the page last supplied. */
    static void show(Context ctx) {
        SharedPreferences p = prefs(ctx);
        ensureChannel(ctx);
        String title = p.getString("remindTitle", ""), body = p.getString("remindBody", "");
        if (title.isEmpty()) title = "Time for Chinese";
        if (body.isEmpty()) body = "Open HSK Reader for today's deck.";
        Intent open = new Intent(ctx, MainActivity.class).putExtra("open", "#today").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent tap = PendingIntent.getActivity(ctx, 2, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(ctx, CHANNEL) : new Notification.Builder(ctx);
        b.setSmallIcon(R.drawable.ic_notify).setContentTitle(title).setContentText(body).setContentIntent(tap).setAutoCancel(true);
        if (Build.VERSION.SDK_INT < 26) b.setPriority(Notification.PRIORITY_DEFAULT);
        try { ((NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE)).notify(NOTIFY_ID, b.build()); } catch (Exception ignored) { }
    }
}
