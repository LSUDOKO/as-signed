# As Signed for Android

A small Android app around [as-signed.adoranto737.workers.dev](https://as-signed.adoranto737.workers.dev). It opens the checker in one screen. The checking itself is done by the website, so the app needs an internet connection and website updates need no new app.

## What it adds to the website

- **An alert you can feel.** When a day, a number or a "not" was said aloud but not seen signed, the phone vibrates in three long pulses, also in silent mode, and shows a notification with the word. There is no sound. The notification should appear on a paired watch; not tested on one.
- **The screen stays on** during a live session.
- **Share a video to it.** Pick As Signed in the share sheet of your gallery or another app, and the video opens in the checker.
- **Turning or unfolding the phone** does not restart a live session.

If you leave the app during a live session, Android stops the camera. The page is still there when you come back.

## Permissions

| Permission | Why |
| --- | --- |
| Camera | To see the interpreter. Asked for when you start a live session. |
| Microphone | To hear what is said aloud. Asked for at the same time. |
| Notifications | To show the alert, also on the lock screen. Without it the phone still vibrates. |
| Vibrate, audio settings, internet | Needed for the alert, the microphone and the website. Android does not ask about these. |

Only the As Signed website can load inside the app or use these. Other links open in your browser. The app does not ask for access to your files: you pick or share one video at a time.

## Build

You need JDK 17 and the Android SDK (platform 36).

```sh
export ANDROID_HOME=~/Android/Sdk
./gradlew assembleRelease lintRelease
```

The app is written to `app/build/outputs/apk/release/app-release.apk`. It works on Android 10 and newer.

The signing key is not in this repository. The build reads `~/.config/as-signed/android/keystore.properties`:

```
storeFile=/full/path/as-signed.jks
storePassword=...
keyAlias=as-signed
```

Without that file the build uses your debug key. Android installs an update only if it has the same key as the installed app, so keep a backup of the key.

The debug build opens `http://localhost:8788` instead of the live site. Run the site there and connect the phone with `adb reverse tcp:8788 tcp:8788`.
