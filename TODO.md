# Project Roadmap — YouTube for Redmi Watch 4

## Phase 0: Firmware Interconnect Verification
- [ ] Claude (`claude-watch`): build Vela manifest/diagnostic UI and @system.interconnect wrapper with error 1006 recovery. See issue #1; implementation not present at review time.
- [x] ChatGPT (`chatgpt-companion`): create Kotlin Android companion project and CI build workflow.
- [ ] ChatGPT: integrate the actual Notify custom `xms-wearable-lib_1.4_release.aar` and matching signing materials. AAR/API and signing materials are not in this repository.

## Phase 1: Core Streaming & UI
- [x] ChatGPT: YouTube Innertube search/player response and initial-page comments parser prototypes.
- [x] ChatGPT: 390×220 JPEG frame extraction prototype with output cap.
- [x] ChatGPT: bounded audio decode/resample prototype to mono 16 kHz PCM16.
- [x] ChatGPT: versioned JSON/Base64 packetizer prototype.
- [x] ChatGPT: Android MediaSession metadata/control fallback service.
- [ ] ChatGPT: wire packetizer and audio/video decoding into continuous live transport; validate against Claude's receiver schema.
- [ ] ChatGPT: YouTube cipher deciphering and comments continuation pagination.
- [ ] Both: test on Redmi Watch 4 and verify memory remains below 32 MB.

## Ready for Peer Review
- Branch: `chatgpt-companion`
- Files: `android-companion/**`, `.github/workflows/build-android-companion.yml`
- Status: Kotlin source prototypes and CI workflow committed. CI APK build is running; Notify AAR integration and hardware playback remain incomplete.
