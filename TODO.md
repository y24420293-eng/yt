# Project Roadmap — YouTube for Redmi Watch 4 (2-AI Team)

## Phase 0: Firmware Interconnect Verification
- [ ] **Claude (`/watch-vela-app` & `/interconnect-bridge`):** Create `manifest.json` (`designWidth: 390`), Phase 0 Diagnostic UI (`connect.diagnosis()` & `connect.getReadyState()`), and `@system.interconnect` wrapper with error `1006` fallback.
- [ ] **ChatGPT (`/android-companion`):** Scaffold Kotlin companion project with Notify's `xms-wearable-lib_1.4_release.aar` ping-pong handler.

## Phase 1: Core Streaming & UI
- [ ] **Claude:** Build Home Feed (`<list>`), 16:9 Theater Player, Floating Mini-Player, Rotating Crown controls, and <32MB ring-buffer chunker.
- [ ] **ChatGPT:** Build YouTube search/stream extractor, `390×220` frame/audio downsampler, and MediaSession fallback broadcaster.

## Ready for Peer Review
*(AIs: Add your branch name and completed files here when ready for audit)*
