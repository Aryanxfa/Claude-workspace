# Intent Interceptor

A minimal Android app for debugging `upi://` (and other implicit) intents.
It registers itself as a handler for the `upi` scheme, so when another app
fires `ACTION_VIEW upi://...`, this app shows up in the chooser next to
real UPI apps. Picking it doesn't process a payment — it dumps the exact
intent contents (action, URI, query params, extras) to screen and Logcat
instead.

Use this when the app you're debugging can't itself speak UPI, and you
need to see what intent a real UPI flow (or your test harness) is actually
producing.

## Build

Open the project root in Android Studio and run it, or from the command
line with an Android SDK installed (`ANDROID_HOME` set, or a
`local.properties` with `sdk.dir=...`):

```
./gradlew assembleDebug
```

The APK is produced at `app/build/outputs/apk/debug/app-debug.apk`.

## Install

```
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

## Use

1. In the app under test, trigger whatever action fires the `upi://` link
   (e.g. tapping "Pay with UPI").
2. In the resulting chooser, pick **Intent Interceptor**.
3. The screen shows the intercepted intent's action, URI, scheme/host/path,
   query parameters, and all extras. Use **Copy** to grab the dump.

Everything shown is also written to Logcat under the tag `IntentIntercept`:

```
adb logcat -s IntentIntercept
```

### Firing a test intent without a real UPI app

```
adb shell am start -a android.intent.action.VIEW \
  -d "upi://pay?pa=test@upi&pn=Test&am=1&cu=INR" \
  com.aryanxfa.intentintercept
```

### Intercepting other schemes/hosts

Add more `<data android:scheme="..." android:host="..." />` entries to the
second `<intent-filter>` in
`app/src/main/AndroidManifest.xml` to catch additional link types
(e.g. a custom deep-link scheme your own app uses). Avoid registering a
broad catch-all (like plain `https`) permanently — it will start
intercepting unrelated links system-wide; add it temporarily for a
debugging session and remove it afterward.
