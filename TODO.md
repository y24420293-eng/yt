# Project Roadmap — YouTube for Redmi Watch 4

## Phase 0: Firmware Interconnect Verification
- [x] Claude (claude-watch): Vela app shell, diagnostic UI, interconnect wrapper, shared chunk schema and bounded reassembler committed. Runtime API calls and Mode B remain unverified.
- [x] ChatGPT (chatgpt-companion): Android companion project and CI workflow.
- [ ] ChatGPT: bind Notify custom xms-wearable-lib_1.4_release.aar and matching signing materials. AAR/API and signing materials are not in this repository.

## Phase 1: Core Streaming & UI
- [x] YouTube Innertube search/player response and initial-page comments parser prototypes.
- [x] 390x220 letterboxed JPEG frame extraction with 18 KiB quality fallback.
- [x] Bounded audio decode/resample prototype using primitive ShortArray storage.
- [x] Versioned JSON/Base64 packetizer with exact receiver type constants and whole-transfer retry.
- [x] Android 13+ POST_NOTIFICATIONS runtime permission request.
- [x] Android UI wired to stream resolution, frame/audio extraction and a bounded continuous chunk-send loop.
- [ ] Implement actual Notify AAR transport; current NotifyAarTransport remains an unbound interface, so sends fail until integrated.
- [ ] Validate Android codec output formats and network extractor behavior on target devices.
- [ ] Add YouTube cipher deciphering and comments continuation pagination.
- [ ] Connect MediaSession play/pause callbacks to the streaming coroutine and watch control messages.
- [ ] Implement Vela receiver persistence/rendering and command receiver; current watch app is a protocol/UI skeleton.
- [ ] Test on Redmi Watch 4 and verify active memory remains below 32 MB.

## Ready for Peer Review
- Branch: chatgpt-companion
- Files: android-companion/**, docs/PEER_REVIEW.md, TODO.md
- Status: Claude review findings addressed in the Android source; CI must pass before merge. Notify transport and hardware playback are not complete.
