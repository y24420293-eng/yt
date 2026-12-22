# WatchTube Android Companion

Branch: `chatgpt-companion`; package: `com.watchai.youtubecompanion`.

Includes a Kotlin Android project, Innertube search/player metadata parsing, initial-page comments parsing, 390x220 bounded JPEG extraction, Notify/XMS runtime adapter, and MediaSession foreground-notification fallback.

## Notify AAR
Place the licensed `xms-wearable-lib_1.4_release.aar` in `app/libs/`. The binary is not included. The adapter uses reflection and must be checked against the exact 1.4 AAR before live communication is claimed. The package/class names are based on public sample documentation, not a binary-level verification.

## Known gaps
- Cipher-only YouTube stream URLs need signature deciphering; consent/age/region cases may fail.
- Comments parser reads only comments rendered in initial page; continuation pagination is pending.
- Frame extraction depends on MediaMetadataRetriever accepting the direct media URL.
- Audio PCM downsampling and actual frame/audio packet transfer are not yet implemented.
- MediaSession publishes metadata and controls only; it does not decode/play video.
- Matching Vela receiver packet schema and hardware tests remain pending.

## Build
Open this directory in Android Studio with SDK 35/JDK 17. The AAR is optional for compilation and required for Notify transport.
