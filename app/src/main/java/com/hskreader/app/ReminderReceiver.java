package com.hskreader.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Fires the daily reminder and lines up tomorrow's; after a reboot, lines up the next one again. */
public class ReminderReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent intent) {
        String a = intent == null ? null : intent.getAction();
        if (Reminder.ACTION.equals(a)) Reminder.show(ctx);
        Reminder.schedule(ctx);
    }
}
