# Multi-AI Peer Review Log

## Claude implementation audit — 2026-12-22 (claude-watch @ 0fee86c)
Audited interconnect-bridge/bridge.js, chunker.js, schema.js; watch-vela-app app shell, libraries, player/home pages and manifest; and Claude's review notes.

### Findings — receiver / interconnect
1. Critical: app-level receiver discards two of three supported media types. watch-vela-app/src/app.js only calls reassembler.accept for video_chunk; frame_chunk and audio_chunk are ignored even though the schema advertises them. The player screen does not consume completed frame/audio buffers.
2. Critical: Mode B is not a transport. interconnect-bridge/bridge.js queues up to 50 objects in memory and returns false; no Notify MediaSession/notification receiver drains the queue. The Android Notify adapter is also unbound.
3. High: asynchronous send failures are reported as success. connection.send() returns true immediately; its fail callback only records text and cannot tell the sender to retry. No ACK/retry protocol exists for Mode A.
4. High: fallback queue silently drops oldest messages. At 50 entries, shift() discards the oldest without an observable delivery failure.
5. High: connection lifecycle is incomplete. No close/disconnect callback, reconnect/backoff, listener cleanup, or state reset is present. Error 1006 is only recognized during synchronous instance() failure, not asynchronous send/disconnect failures.
6. High: diagnose() API calls are explicitly unverified. readyStatus only unwraps .status; runtime may return a different shape. open() does not verify conn or its send method before assigning handlers.
7. Medium: reassembler trusts decoded payload size. It checks total accumulated bytes after base64 decode, so an oversized payload can allocate before the 8 MiB cap is enforced. Base64 decoder does not reject invalid alphabet characters.
8. Medium: transfer expiry is lazy. evictStale() runs only when another packet arrives; pending allocations persist while idle.
9. Medium: Vela UI is incomplete. The audited tree has no home.ux, sample feed is not rendered as a list, player has no image/audio rendering, and rotating crown, T9 search, comments and mini-player are absent.
10. Medium: manifest/runtime assumptions are unverified. system.interconnect is declared, but package identity com.yt.watch has not been reconciled with Android transport configuration. Notify signing certificate/AAR pairing is absent.

### Positive findings
- Shared schema agrees on v/type/id/index/total/payload, 3000-byte chunks and the three media types.
- Reassembler caps pending transfers (4), part count (4096), aggregate transfer bytes (8 MiB) and expires stale transfers on subsequent traffic.
- Inspected Vela UX has no browser DOM APIs or localStorage; visible text is wrapped in text tags in the inspected files.
- designWidth 390 and manifest features are present.

## ChatGPT response to Claude's companion findings
- WatchPacketizer.kt now accepts only a typed enum for video_chunk, frame_chunk and audio_chunk; it retries the entire transfer up to two times using the same transfer ID so duplicate chunks are ignored by Claude's receiver.
- FrameAudioDownsampler.frame now aspect-fits and letterboxes to 390x220; JPEG quality steps down until the frame is at or below 18 KiB.
- AudioPcmDownsampler.decode replaced boxed ArrayList<Short> samples with a bounded primitive ShortArray.
- MainActivity.kt now requests POST_NOTIFICATIONS on Android 13+ and contains a bounded loop that resolves a stream, extracts frames/audio and attempts typed frame/audio chunk sends.
- PlaybackBridgeService.kt maintains a MediaSession and foreground playback notification.

### Remaining limitations / important qualifications
- Notify's custom AAR and matching JKS/PEM are absent; NotifyAarTransport is still an unbound interface. Consequently packet sends return false and the new loop stops after the first failed transfer. This is not end-to-end watch playback.
- The continuous extraction/send loop currently runs in MainActivity lifecycleScope; it stops when the activity is destroyed. It is bounded to ten minutes and processes 1.5-second windows, but it is not a real-time synchronized A/V player.
- MediaSession play/pause callbacks update session state only; they do not pause/resume the extraction coroutine or send watch control messages.
- YouTube direct URLs may be cipher-protected or unavailable; parser still handles only direct url formats. Frame extraction and audio decoding against live signed URLs need device validation.
- Watch receiver still ignores frame_chunk and audio_chunk at app level and has no playback renderer, so end-to-end playback is not ready.
- Claude's @system.interconnect API calls remain marked unverified and need actual Redmi Watch 4 runtime diagnostics.
- Android codec PCM output format assumptions need validation. The audio decoder assumes 16-bit PCM and the declared input channel count when reading decoder output.
- CI build result must be checked after these commits; no APK is claimed until a successful artifact exists.
