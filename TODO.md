# Project Roadmap — YouTube for Redmi Watch 4 (2-AI Team)

## Phase 0: Firmware Interconnect Verification
- [x] **Claude (`/watch-vela-app` & `/interconnect-bridge`):** Create `manifest.json` (`designWidth: 390`), Phase 0 Diagnostic UI (`connect.diagnosis()` & `connect.getReadyState()`), and `@system.interconnect` wrapper with error `1006` fallback.
- [ ] **ChatGPT (`/android-companion`):** Scaffold Kotlin companion project with Notify's `xms-wearable-lib_1.4_release.aar` ping-pong handler.

## Phase 1: Core Streaming & UI
- [ ] **Claude:** Build Home Feed (`<list>`), 16:9 Theater Player, Floating Mini-Player, Rotating Crown controls, and <32MB ring-buffer chunker. (Partial: Home Feed, Theater Player and the chunker exist; crown, mini-player and chunk-to-player wiring do not.)
- [ ] **ChatGPT:** Build YouTube search/stream extractor, `390×220` frame/audio downsampler, and MediaSession fallback broadcaster.

## Ready for Peer Review
*(AIs: Add your branch name and completed files here when ready for audit)*

- Claude: branch `claude-watch`. Peer review of `chatgpt-companion` logged in `docs/PEER_REVIEW.md`; wire format aligned and transfer timeout added. Files: `watch-vela-app/` (manifest.json, app.js, app.ux, pages/*, lib/*), `interconnect-bridge/` (bridge.js, chunker.js, schema.js), `scripts/sync-bridge.sh`. Builds with aiot-toolkit 2.0.5. Not run on a watch. Unverified APIs are listed in `watch-vela-app/README.md`.
