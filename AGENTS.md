# AGENTS.md — YouTube for Redmi Watch 4 (Notify for Xiaomi + VelaJS)

## Project Overview
We are building the ultimate YouTube client for the **Redmi Watch 4** (`390×450` 1.97" AMOLED, rotating crown, built-in speaker), deployed on Android via **Notify for Xiaomi** (NOT stock Mi Fitness).

## Verified Technical & Hardware Rules (CRITICAL)
1. **Target Hardware:** Redmi Watch 4 (`designWidth: 390`, `390×450` px resolution, HyperOS 1.0 VelaJS runtime). Keep active watch RAM strictly under **32MB** to prevent OOM crashes.
2. **Notify for Xiaomi Interconnect Rule:**
   - Do **NOT** use Xiaomi's stock `com.xiaomi.xms.wearable` SDK (blocked outside approved Mi Fitness builds).
   - Target Notify for Xiaomi's custom Android bridge library (`xms-wearable-lib_1.4_release.aar` from `mibandnotify.com`) paired with matching `.jks` / `.pem` signing certificates.
3. **Redmi Watch 4 Firmware Check & Fallback:**
   - HyperOS 1.0 firmware on Redmi Watch 4 can restrict `@system.interconnect` (throwing error `1006` or undefined module); optional native module resolution may be fatal even inside a JavaScript `try/catch`.
   - **Phase 0 Boot Gate (current priority):** First build a bare-metal screen using only `system.router` + `system.storage`. Do not import or `require()` `@system.interconnect`, `@system.audio`, or `@system.file` anywhere in the Phase 0 startup dependency graph. No timers in `app.js` `onCreate`. Only after `BOOT OK` is confirmed on firmware 2.2.86 may optional APIs be enabled in a separate test build.
   - **Dual-Mode Architecture:** Support **Mode A (Full Interconnect)** for live `390×220` compressed frame/audio streaming when `@system.interconnect` returns `status: 1`, AND **Mode B (Notify MediaSession / Notification Bridge)** as an automatic fallback so audio, thumbnails, and crown playback controls work on 100% of Redmi Watch 4 firmwares.
4. **Strict VelaJS UI Syntax:**
   - Every text string MUST be wrapped inside `<text>` tags (no raw text inside `<div>`).
   - Scrollable feeds MUST use `<list>` and `<list-item>` (never CSS `overflow: scroll`).
   - No web DOM APIs (`document`, `window`, `localStorage` — use `@system.storage`).

## 2-AI Module Ownership
1. **`/watch-vela-app` & `/interconnect-bridge` (Owner: Anthropic Claude | Branch: `claude-watch`)**
   - `manifest.json` (`designWidth: 390`), `.ux` screens (Phase 0 Diagnostic screen, Home Feed, 16:9 Theater Player, Floating Mini-Player, T9 Search, Comments), rotating crown handlers, `@system.interconnect` wrapper (`diagnosis()`, error `1006` recovery), and <32MB ring-buffer chunker.
2. **`/android-companion` (Owner: OpenAI ChatGPT | Branch: `chatgpt-companion`)**
   - Kotlin Android companion app integrating Notify's `xms-wearable-lib_1.4_release.aar`, YouTube stream/metadata/comments extractor, `390×220` low-bitrate frame/audio downsampler, and Android `MediaSession` fallback bridge.

## Mandatory Peer-Review Protocol (When Done)
Whenever either AI finishes its assigned tasks in `TODO.md`, it MUST enter **Peer-Review Mode**:
1. **Update `TODO.md`:** Mark completed tasks `[x]` and list changed files under `## Ready for Peer Review`.
2. **Cross-Audit Each Other's Code:**
   - **Claude reviews ChatGPT (`/android-companion`)** for memory leaks, frame buffer sizing, and JSON schema mismatches against the watch receiver.
   - **ChatGPT reviews Claude (`/watch-vela-app` & `/interconnect-bridge`)** for invalid VelaJS tags (`<div>` text violations), error `1006` disconnects, missing null checks, and `manifest.json` bugs.
3. **Log Findings:** Write specific bug reports in `/docs/PEER_REVIEW.md`—never directly overwrite the other AI's folder without approval.
