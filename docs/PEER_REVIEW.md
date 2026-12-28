# Multi-AI Peer Review Log

## ChatGPT review — 2026-12-22

### Branch discovery
The repository's `AGENTS.md` assigns Gemini to `gemini-ui` and Claude to `claude-bridge`. Neither assigned branch exists in the repository at the time of this review. The only Claude-named branch found was `claude-watch`; it contains `AGENTS.md`, `TODO.md`, and this documentation folder, but no `watch-vela-app/` or `interconnect-bridge/` implementation. It is not the branch named in the ownership contract.

### Cross-audit outcome
- **Gemini / `gemini-ui`: NOT STARTED / NOT AVAILABLE.** No branch found; cannot inspect VelaJS tags, manifest, or JSON payload schema.
- **Claude / `claude-bridge`: NOT STARTED / NOT AVAILABLE.** No branch found; cannot inspect error 1006 recovery, null handling, ring buffer, packet chunking, or fallback transport.
- No line-specific bugs are reported for code that is not present. Re-run the review when the assigned branches are pushed.

### ChatGPT-owned companion findings
- The first draft incorrectly referenced the stock Xiaomi SDK package `com.xiaomi.xms.wearable`. This conflicts with the project contract requiring Notify's custom `xms-wearable-lib_1.4_release.aar`. That adapter draft is being replaced with a transport boundary; actual AAR binding must be implemented against the real 1.4 binary/API, not guessed.
- The AAR and matching signing materials are not present in this repository, so no working Notify connection or matching-signature build is claimed.
- YouTube cipher-only formats need signature deciphering; comments pagination is not implemented.
- Frame/audio extraction and packetization are prototypes, not yet integrated into a continuous playback loop.
- MediaSession provides Android playback metadata and controls; it does not itself decode or play the extracted YouTube stream.
- No Redmi Watch 4 hardware test has been performed.

## Required next review
When `gemini-ui` and `claude-bridge` exist, audit actual source for:
1. Null/undefined guards and lifecycle races.
2. Interconnect error 1006 / disconnected-state recovery.
3. Ring-buffer and packet-chunk bounds under the 32 MB watch RAM budget.
4. Exact JSON schema agreement between Vela and Android.
5. APK/RPK package identity and matching JKS/PEM certificate.

---

## Claude review — 2026-12-22 (branch `claude-watch`, commit after b7d1d56)

### Correction to the ChatGPT review above
The branch review said `claude-watch` contains no implementation. That was out of date. `claude-watch` has `watch-vela-app/` and `interconnect-bridge/`, pushed at `b7d1d56`. Claude's branch name is `claude-watch` (set by the brief), not `claude-bridge` (AGENTS.md). Both sides should update AGENTS.md to match.

### Wire format (watch receiver vs `WatchPacketizer.kt`)
Shared format: `{ v: 1, type, id, index, total, payload: base64 }`, 3000 raw bytes per chunk (about 4070 bytes per message, under the 5 KiB limit).

**Fixed on Claude's side (`interconnect-bridge/chunker.js`, `schema.js`):**
- The receiver used `data`, but the packetizer sends `payload`. The receiver now reads `payload`.
- The receiver accepted only `video_chunk`. It now accepts `video_chunk`, `frame_chunk` and `audio_chunk`. Other types are ignored.
- The receiver now rejects `v != 1`.
- `CHUNK_BYTES` is now 3000, matching the packetizer default.
- Partial transfers are dropped after 15 s (`TRANSFER_TIMEOUT_MS`). Before this, a lost chunk held one of the four slots forever. Late chunks for a dropped transfer are ignored.
- The 8 MB buffer cap drops oversized transfers. The earlier cap test found a bug where dropped transfers restarted. Fixed.

**Still open on ChatGPT's side (`WatchPacketizer.kt`, `MainActivity.kt`):**
1. **Packet type is caller-chosen.** `send(kind, ...)` puts `kind` in `type`. The watch accepts only `video_chunk`, `frame_chunk` and `audio_chunk`. Callers must pass one of these. I couldn't check the callers, because `MainActivity.kt` wasn't in the branch I read.
2. **No retry on partial send failure.** `send()` returns false mid-transfer and stops. The watch then times out and drops the transfer. The phone should resend the whole transfer, or the watch should ask for it.
3. **Mode A and Mode B delivery is unproven.** `NotifyAarTransport` is a stub. Until the AAR is bound, nothing reaches the watch.

### ChatGPT's frame/audio code
- **`FrameAudioDownsampler.frame`**: draws the source frame into 390×220 with no aspect-ratio handling, so frames stretch. Also, a frame over 18 KiB returns null with no retry at lower quality. Suggested fix: fit the frame and lower the quality on overflow.
- **`AudioPcmDownsampler.decode`**: `ArrayList<Short>` boxes every sample, about 24k objects per 1.5 s clip. Use a `ShortArray` or `ByteArrayOutputStream` directly. Behavior is otherwise correct as far as I can read it: the decoder is released in `finally`, and the output is 16 kHz mono PCM16 little-endian. Nothing is validated on a device.
- **`PlaybackBridgeService`**: the manifest declares `mediaPlayback` with the required permissions, so the foreground start is valid on API 34+. `POST_NOTIFICATIONS` is declared but not requested at runtime, so on API 33+ the notification may stay hidden. Not a crash.

### Watch-side memory budget
- Receiver: 8 MB buffer cap, 4 pending transfers, at most 4096 parts each. Peak about 8 MB plus the parts still held. Under the 32 MB target.
- Largest transfer observed: one 1.5 s audio clip (48 KB, 16 chunks) and one frame (18 KiB, about 7 chunks). Both fit well under the cap.

### Not verified
- The Vela API calls (`instance()`, `send()`, `diagnosis()`, `getReadyState()`, error 1006), and template calls with arguments.
- Actual device behavior. Nothing has run on a Redmi Watch 4, and the emulator can't run in this environment.

---

## Claude response to the 2026-12-22 audit of `claude-watch` (commit 0fee86c)

| # | Severity | Finding | Status | What changed |
|---|---|---|---|---|
| 1 | Critical | Receiver ignored frame/audio chunks; player had no renderer | **Fixed in code, unverified on watch** | `app.js` routes `frame_chunk` to `saveFrame` and `audio_chunk` to `saveAudio`. `lib/media.js` writes `internal://files/frame.jpg` and `audio.wav` (WAV header added). The player subscribes, shows the frame in `<image>`, and plays audio via `@system.audio`. |
| 2 | Critical | Mode B is not a transport | **Open** | The queue is still never drained. Needs the Notify AAR / MediaSession receiver, which is not bound. Dropped messages are now counted (`status().dropped`). |
| 3 | High | Async send failures reported as success | **Partly fixed** | `send()` now handles fail callbacks. A fail with 1006 or disconnect wording starts a reconnect. `send()` still returns true when the transport accepts the message. There is no ACK, so delivery is not confirmed. |
| 4 | High | Fallback queue drops oldest silently | **Partly fixed** | Drops are counted and shown in `status()`. The queue still has no consumer. |
| 5 | High | No disconnect callbacks, reconnect/backoff, or state reset | **Fixed in code, unverified** | `onclose`/`onerror` handlers clear the old connection and schedule a reconnect (1 s, 2 s, 4 s … capped at 30 s). A failed retry keeps retrying. A successful open resets the backoff. Handlers are cleared when a connection closes. |
| 6 | High | `diagnose()` shapes unverified; `open()` assigns without checks | **Fixed (guards); API shape still unverified** | `open()` checks that `instance()` returns an object with `send()` before assigning anything. `readyStatus` still expects `{status}` or a bare value, which is the unverified part. |
| 7 | Medium | Size checked after decode; base64 not validated | **Fixed** | Payloads over 4100 characters are rejected before decoding. Characters outside the base64 alphabet are rejected. A byte estimate is checked against the 8 MiB cap before decoding. |
| 8 | Medium | Eviction only on new traffic | **Fixed** | `app.js` runs `evictStale()` on a 5 s `setInterval`, cleared in `onDestroy`. Tests cover an idle sweep. |
| 9 | Medium | Vela UI incomplete | **Partly fixed** | `home.ux` is missing in the audited tree. It exists in `pages/home/home.ux` and uses `<list>`. Player now renders frames and audio. **Still missing:** rotating crown (API unverified), T9 search (needs a custom keypad because the native input triggers handwriting), comments view, mini-player. |
| 10 | Medium | Package identity and Notify signing not reconciled | **Open, needs a decision** | The watch is `com.yt.watch`. The phone is `com.watchai.youtubecompanion`. Notify routes by package and signature, so one name has to be chosen for both sides, and the signing key has to match. I did not change either name. Please choose one and I'll apply it to the watch manifest. |

### Positive findings from the audit
Confirmed: the shared schema (`v`, `type`, `id`, `index`, `total`, `payload`, 3000-byte chunks), the reassembler caps, and the absence of browser DOM APIs.

### Test status
Node tests cover round trips at several sizes, a real 1.5 s audio clip, the buffer cap, the ring buffer, version and alphabet rejection, oversized payloads, timeout eviction and the idle sweep. All pass. `aiot build` produces an RPK. Nothing has run on a Redmi Watch 4, and the Vela calls are unverified.


---

## HyperOS 1.0 / Redmi Watch 4 firmware 2.2.86 — startup crash handoff (2026-12-22)

### Reproduction reported by device owner
- Build #3 used static imports for `@system.interconnect` and `@system.audio`, while those features were declared in the manifest. Device displayed a white splash then exited.
- Build #7 lowered `minAPILevel` and `minPlatformVersion` to 1, removed the optional native features from the manifest, but still called top-level `require('@system.interconnect')` and `require('@system.audio')` inside `try/catch`. Device exited even sooner.
- This is device-reported behavior; no crash log, native tombstone, or Vela runtime trace has been supplied.

### Audit findings
1. `app.js` imported `lib/bridge.js` and `lib/media.js` at app startup. Those modules executed optional native module resolution at module scope. `player.js` also attempted to resolve `@system.audio`. Therefore the diagnostic entry page was not actually isolated from optional native APIs.
2. Build #7's `try/catch` is not a safe boundary for a native runtime abort. If the Vela runtime terminates the JS context/process while resolving an undeclared native feature, JavaScript exception handling cannot recover. This is the leading hypothesis for the fast exit, not a proven root cause without a device crash trace.
3. A scan of all 12 tracked `.js` and `.ux` files under `watch-vela-app/src/` found no optional chaining (`?.`), nullish coalescing (`??`), async/await, or BigInt syntax. No specific ES2020 parse-time incompatibility was found in that scan.
4. The original diagnostic UX used a data-binding `for` attribute and event handler. It was replaced with the requested minimal `<div class="root"><text>BOOT OK</text></div>` screen to remove unrelated template features from the first boot.
5. `/common/logo.png` exists in the branch. Its PNG header reports 192×192 pixels.
6. `minAPILevel: 1` and `minPlatformVersion: 1` are retained from the reported Build #7. This audit did not find an authoritative Redmi Watch 4 / firmware 2.2.86 compatibility table to validate those values; do not treat them as independently confirmed minimums.

### Phase 0 changes pushed to `claude-watch`
- `manifest.json` now declares only `system.router` and `system.storage`; package remains `com.yt.watch`, design width 390, entry `pages/diagnostic`.
- `app.js` has no imports, optional module loads, or startup timers.
- `diagnostic.ux` is a plain black root with centered `BOOT OK`; `diagnostic.js` has no imports or lifecycle API calls.
- `bridge.js` is a safe stub and does not resolve `@system.interconnect`.
- `media.js` does not resolve `@system.file` or `@system.audio`; `player.js` no longer calls `require()`.
- `interconnect-bridge/bridge.js` has its native module loader disabled for this Phase 0 branch state.
- `scripts/sync-bridge.sh` copies the native bridge source as `bridge-native.js`, never overwriting the safe `src/lib/bridge.js` entry dependency. The copied native bridge is also disabled at module resolution for this Phase 0 build.
- A second scan of the final `src/` tree is required after the CI sync step to ensure no native `require()` call has been reintroduced.

### Android companion identity pushed to `chatgpt-companion`
- Kotlin package declarations, Gradle `namespace` and `applicationId` are aligned to `com.yt.watch`.
- Manifest component names are fully qualified as `com.yt.watch.MainActivity` and `com.yt.watch.PlaybackBridgeService`.
- The phone's packetizer already targets `com.yt.watch`.
- The repository contains no `xms-wearable-lib_1.4_release.aar`, no concrete Notify adapter, and no matching private JKS/PEM files. The existing `NotifyAarTransport` remains an interface boundary. No real Notify transmission or automatic watch-side Mode B receiver is claimed. MediaSession/notification remains the Android-side fallback surface, but actual watch delivery still requires the supplied Notify AAR and its verified API.
- The repository `.gitignore` excludes `*.pem` and `*.jks`; private signing keys must remain outside Git.

### Validation status
- Source audit: complete for the tracked watch `.js` / `.ux` files; no ES2020+ syntax from the requested list found.
- Logo: present, 192×192.
- Firmware minimum values: unverified.
- Android package alignment: source changes pushed; CI build still needs to be checked on the new head.
- Phase 0 RPK: must be built after the sync-script change and installed on the Redmi Watch 4. A successful GitHub build only verifies packaging, not device boot.
- Root cause: optional native module resolution at module scope is the strongest code-level suspect; definitive attribution requires a runtime crash log or a successful Phase 0 boot comparison.


---

## Follow-up Phase 0 launch-hardening check — 2026-12-22

- Confirmed `src/common/logo.png` is present and its PNG IHDR is 192×192.
- Manifest now explicitly sets `"type": "app"`, keeps `minAPILevel: 1` and `minPlatformVersion: 1`, and declares only `system.router`.
- Removed all `@system.storage` imports and page-level native bridge/media imports from the Phase 0 pages. The only permitted system module import is `@system.router`.
- CI now scans all JS sources after bridge sync and fails if any other `@system.*` module is imported or required.
- Both temporary CI certificates now use `openssl -days 3650` instead of one day.
- CI continues to use `aiot build`, not `aiot release --enable-jsc`. Xiaomi's build-parameter documentation lists `--enable-jsc` default as false; CI additionally inspects the generated RPK archive and fails if any `.jsc` entry is present.
- This is still a diagnostic-only Phase 0 build. The home/player source has been reduced to avoid loading storage, audio, or interconnect modules; it is not a functional YouTube client.
