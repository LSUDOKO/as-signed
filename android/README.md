# As Signed for Android

A small Android app around [as-signed.adoranto737.workers.dev](https://as-signed.adoranto737.workers.dev). It opens the checker in one screen. The checking itself is done by the website, so the app needs an internet connection and website updates need no new app.

## What it adds to the website

- **An alert you can feel.** When a day, a number or a "not" was said aloud but not seen signed, the phone vibrates in three long pulses, also in silent mode, and shows a notification with the word. There is no sound. A watch that mirrors phone notifications can show it too. A test alert showed up on a Noise ColorFit Pro 5.
- **The screen stays on** during a live session.
- **Share a video to it.** Pick As Signed in the share sheet of your gallery or another app, and the video opens in the checker.
- **Turning or unfolding the phone** does not restart a live session.

If you leave the app during a live session, Android stops the camera. The page is still there when you come back.

## The watch app

[`watch/`](watch) is a separate app for Wear OS 3 and newer. It is one screen in plain Android code, with no libraries and no phone needed.

1. Open it. It asks the website for a code and shows it.
2. On the live page, open "Show alerts on a watch too" and type the code.
3. The watch keeps one request open and waits. When the page raises a word, the watch buzzes in the same three pulses and turns gold. A tap clears the watch, and "I saw it" on the page clears both.

It says "Not live" when no session runs, and "No connection" when it cannot reach the website. The screen stays on while the app is open, which uses battery. Permissions: internet and vibration.

Our own tests ran on a Wear OS 5 emulator. We have not checked the buzz or timed an alert from this app on a real watch. The [Watch workflow](../.github/workflows/watch.yml) starts the emulator in GitHub Actions and films it.

```sh
./gradlew :watch:assembleRelease
adb install watch/build/outputs/apk/release/watch-release.apk
```

## Permissions of the phone app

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
