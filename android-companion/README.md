# WatchTube Android Companion

Branch: `chatgpt-companion`; package: `com.watchai.youtubecompanion`.

## Implemented source prototypes
- Kotlin Android project with a GitHub Actions debug-APK workflow.
- YouTube Innertube search and player-response parsing; initial-page comments parsing.
- 390x220 JPEG frame extraction with an 18 KiB output cap.
- Audio decoder prototype producing mono 16 kHz PCM16 from a bounded segment.
- Chunk packetizer using versioned JSON/base64 packets (3,000-byte payload chunks).
- Reflective Notify/XMS bridge diagnostic, listener and send adapter.
- Android MediaSession metadata/control broadcaster with a foreground notification fallback.

## Notify AAR
Place the licensed `xms-wearable-lib_1.4_release.aar` in `app/libs/`. The binary is not included. Public documentation points to the `com.xiaomi.xms.wearable.Wearable` / MessageApi family, but the actual Notify-distributed 1.4 AAR has not been inspected. Reflection is therefore a compatibility probe, not proof of a working link. Verify the methods, callback type, target identifier, message-size limit and signing match against the actual AAR/demo before hardware use.

## Known limitations
- Cipher-only YouTube formats need signature deciphering; consent, age, region and player-challenge cases may fail.
- Comments are parsed from initial-page HTML only; continuation pagination is not implemented.
- Frame extraction depends on MediaMetadataRetriever accepting the returned direct media URL.
- Audio decoding/resampling is a prototype; codec output PCM format, channel layout and timing need validation across devices.
- Packetizer and decoder are not yet wired into a live playback loop; no end-to-end frame/audio stream to the watch is claimed.
- MediaSession publishes metadata and basic play/pause controls. It does not decode or play the extracted YouTube stream itself.
- No real-device test has been performed. Match the Vela package ID and signing certificate to the Android app.

## Build
Open this directory in Android Studio with JDK 17 and Android SDK 35. The AAR is optional for compilation and required for Notify transport. CI workflow: `.github/workflows/build-android-companion.yml`.
