# WatchTube Android Companion

Branch: chatgpt-companion; package / namespace / applicationId: com.yt.watch.

## Implemented source prototypes
- Kotlin Android project and GitHub Actions debug-APK workflow.
- YouTube Innertube search and player-response parsing; initial-page comments parsing.
- 390x220 aspect-fit, letterboxed JPEG frame extraction with an 18 KiB cap and automatic quality reduction.
- Bounded audio decoder prototype producing mono 16 kHz PCM16 using primitive ShortArray sample storage.
- Typed versioned JSON/Base64 packetizer for video_chunk, frame_chunk and audio_chunk, with whole-transfer retry.
- Android 13+ POST_NOTIFICATIONS runtime permission request.
- MainActivity extraction loop that resolves direct media URLs, extracts bounded audio/frame windows and attempts packet delivery.
- Android MediaSession metadata/control service and foreground playback notification.

## Notify for Xiaomi requirement
The project package identity is aligned to the watch package `com.yt.watch`. The project must use Notify's custom xms-wearable-lib_1.4_release.aar, not the stock Xiaomi SDK as a substitute. Place the licensed AAR in app/libs/. The actual binary and matching JKS/PEM signing materials are not present in this repository. The public Notify documentation identifies the required artifact but does not document its Kotlin API signatures. Consequently, NotifyAarTransport is currently an integration boundary only, and MainActivity's packet sends still return false until a concrete adapter is supplied. The MediaSession/foreground notification is started as the Android-side fallback surface, but it is not itself a Notify packet transport or a watch-side receiver. Implement it after inspecting the exact 1.4 AAR and its matching example; do not infer API class names from the stock SDK. APK and RPK must use the same package identity and matching signing certificate.

## Known limitations
- Notify transport is not connected; NotifyAarTransport has no concrete implementation. Packet sends return false and the extraction loop stops rather than pretending delivery succeeded.
- The current Phase 0 watch build intentionally boots without optional native APIs; it does not yet process/render frame_chunk or audio_chunk. There is no end-to-end watch playback.
- MainActivity owns the bounded extraction/send loop. It is cancelled when the Activity is destroyed; MediaSession play/pause callbacks do not yet control that loop.
- The loop is a sequential extraction prototype, not synchronized real-time A/V playback.
- Cipher-only YouTube formats need signature deciphering; consent, age, region and player-challenge cases may fail.
- Comments are parsed from initial-page HTML only; continuation pagination is not implemented.
- Frame extraction depends on MediaMetadataRetriever accepting the returned direct media URL.
- Audio decoder assumes 16-bit PCM output and the input channel count; codec output format, channel layout and timing need validation across devices.
- No real-device test has been performed.

## Build
Open this directory in Android Studio with JDK 17 and Android SDK 35. Put the Notify AAR in app/libs/ before implementing the transport adapter. CI workflow: .github/workflows/build-android-companion.yml.
