# WatchTube Android Companion

Branch: `chatgpt-companion`; package: `com.watchai.youtubecompanion`.

## Implemented source prototypes
- Kotlin Android project and GitHub Actions debug-APK workflow.
- YouTube Innertube search and player-response parsing; initial-page comments parsing.
- 390x220 JPEG frame extraction with an 18 KiB output cap.
- Audio decoder prototype producing mono 16 kHz PCM16 from a bounded segment.
- Chunk packetizer using versioned JSON/base64 packets (3,000-byte payload chunks).
- Android MediaSession metadata/control broadcaster with a foreground notification fallback.
- A transport boundary for Notify's custom AAR; the actual AAR-specific adapter is deliberately not guessed.

## Notify for Xiaomi requirement
The project must use Notify's custom `xms-wearable-lib_1.4_release.aar`, not the stock Xiaomi SDK as a substitute. Place the licensed AAR in `app/libs/`. The actual binary and matching JKS/PEM signing materials are not present in this repository. The public Notify documentation identifies the required artifact but does not document its Kotlin API signatures. Consequently, `NotifyAarTransport` is currently an integration boundary only. Implement it after inspecting the exact 1.4 AAR and its matching example; do not infer API class names from the stock SDK. APK and RPK must use the same package identity and matching signing certificate.

## Known limitations
- Notify transport is not connected until the custom AAR-specific `NotifyAarTransport` implementation is completed.
- Cipher-only YouTube formats need signature deciphering; consent, age, region and player-challenge cases may fail.
- Comments are parsed from initial-page HTML only; continuation pagination is not implemented.
- Frame extraction depends on MediaMetadataRetriever accepting the returned direct media URL.
- Audio decoding/resampling is a prototype; codec output PCM format, channel layout and timing need validation across devices.
- Packetizer and decoder are not yet wired into a live playback loop; no end-to-end frame/audio stream to the watch is claimed.
- MediaSession publishes metadata and basic play/pause controls. It does not decode or play the extracted YouTube stream itself.
- No real-device test has been performed.

## Build
Open this directory in Android Studio with JDK 17 and Android SDK 35. Put the Notify AAR in `app/libs/` before implementing the transport adapter. CI workflow: `.github/workflows/build-android-companion.yml`.
