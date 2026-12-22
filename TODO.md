# Project Roadmap — YouTube for Redmi Watch 4

## Phase 0: Firmware Interconnect Verification
- [ ] Claude: watch manifest, diagnostic UI, and error 1006 fallback (not present on claude-watch).
- [x] ChatGPT: Kotlin Android companion scaffold and Notify bridge diagnostic adapter (runtime AAR verification pending).

## Phase 1: Core Streaming & UI
- [x] ChatGPT: Innertube search/player response and initial comments parser prototype.
- [x] ChatGPT: 390x220 frame extraction prototype.
- [x] ChatGPT: Android MediaSession metadata/control fallback broadcaster.
- [ ] ChatGPT: verify AAR signatures, implement packet transfer and audio PCM resampling on device.
- [ ] ChatGPT: cipher deciphering and comments continuation pagination.
- [ ] ChatGPT: real-device testing on Redmi Watch 4 with Notify for Xiaomi.

## Ready for Peer Review
- Branch: `chatgpt-companion`
- Files: `android-companion/**`
- Status: source scaffold committed; SDK transport, audio, and hardware validation remain pending.
