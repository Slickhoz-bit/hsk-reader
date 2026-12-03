#!/usr/bin/env bash
# Installs HSK-Reader.apk on the running emulator, starts the app in self-test mode (downloads the model pack,
# loads the three engines, aligns synthetic audio, downloads and verifies the published APK with the in-app updater,
# arms the daily reminder) and fails unless the app reports ok. Used by build.yml.
set -euo pipefail
APK="${1:-HSK-Reader.apk}"
adb wait-for-device
adb shell input keyevent 82 || true
adb install -r "$APK"
adb logcat -c || true
adb shell am start -n com.hskreader.app/.MainActivity --ez selftest true --ez models true --ez update true --ez synth true --ez drive true
echo "waiting for the self-test (model download + engine load)…"
for i in $(seq 1 180); do           # up to 15 minutes
  sleep 5
  if adb logcat -d -s HSK-SELFTEST:I 2>/dev/null | grep -q "HSK-SELFTEST: end"; then break; fi
  if ! adb shell pidof com.hskreader.app >/dev/null 2>&1; then echo "::error::the app process died during the self-test"; adb logcat -d -s AndroidRuntime:E HSK:W HSK-SELFTEST:I | tail -80; exit 1; fi
done
adb logcat -d -s HSK-SELFTEST:I HSK:W HSK:I | tail -40
RESULT=$(adb logcat -d -s HSK-SELFTEST:I | sed -n 's/.*HSK-SELFTEST: result //p' | tail -1)
if [ -z "$RESULT" ]; then echo "::error::no self-test result within the time limit"; exit 1; fi
echo "$RESULT" | python3 -c '
import json,sys
r=json.loads(sys.stdin.read())
print(json.dumps(r,indent=1,ensure_ascii=False))
ok=r.get("ok") is True
st=r.get("status2") or r.get("status") or {}
print("sherpaLib",r.get("sherpaLib"),"ort",r.get("ort"),"loaded",r.get("loaded"),"fa",st.get("fa"),"tone",st.get("tone"),"alignMs",st.get("alignMs"),"toneMs",st.get("toneMs"))
print("synth (phone voice → pcm):",r.get("synth"))
print("drive (foreground service script):",r.get("drive"),"ok" if r.get("driveOk") else "FAILED")
print("in-app update:",r.get("apkDownload"),"build",r.get("apkCode"),"(release says",r.get("versionJson"),")","bytes",r.get("apkBytes"),"of",r.get("apkWant"),"reminder",r.get("reminderStatus"))
sys.exit(0 if ok else 1)'
