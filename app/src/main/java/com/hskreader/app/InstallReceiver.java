package com.hskreader.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;

/** Receives the package installer's status for an in-app update and shows the system's confirmation prompt. */
public class InstallReceiver extends BroadcastReceiver {
    static final String ACTION = "com.hskreader.app.INSTALL_STATUS";

    @Override
    @SuppressWarnings("deprecation")
    public void onReceive(Context ctx, Intent intent) {
        if (intent == null) return;
        int status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        String message = intent.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE);
        if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent confirm = intent.getParcelableExtra(Intent.EXTRA_INTENT);
            if (confirm == null) return;
            MainActivity a = MainActivity.current();
            try {
                if (a != null) a.startActivity(confirm);
                else { confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); ctx.startActivity(confirm); }
            } catch (Exception ignored) { }
            return;
        }
        MainActivity a = MainActivity.current();
        if (a != null) a.installStatus(status, message);
    }
}
