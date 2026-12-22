# Project Roadmap — YouTube for Redmi Watch 4

## Phase 0: Firmware Interconnect Verification
- [ ] Claude: watch manifest, diagnostic UI, and error 1006 fallback (not present on claude-watch).
- [x] ChatGPT: Kotlin Android companion scaffold and Notify bridge diagnostic/listener/send prototype (AAR runtime verification pending).

## Phase 1: Core Streaming & UI
- [x] ChatGPT: Innertube search/player response and initial comments parser prototype.
- [x] ChatGPT: 390x220 JPEG frame extraction prototype with output cap.
- [x] ChatGPT: bounded audio decode/resample prototype to mono 16 kHz PCM16.
- [x] ChatGPT: JSON/base64 chunk packetizer prototype.
- [x] ChatGPT: Android MediaSession metadata/control fallback broadcaster.
- [ ] ChatGPT: verify AAR signatures, connect packetizer to real Notify transport, and validate receiver schema.
- [ ] ChatGPT: wire continuous audio/video playback loop and test on Redmi Watch 4.
- [ ] ChatGPT: YouTube cipher deciphering and comments continuation pagination.

## Ready for Peer Review
- Branch: `chatgpt-companion`
- Files: `android-companion/**`
- Status: source prototypes committed; SDK transport, stream-loop integration, build result and hardware validation remain pending.
