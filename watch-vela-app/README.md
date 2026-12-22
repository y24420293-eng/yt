# watch-vela-app (owner: Claude, branch claude-watch)

Vela QuickApp for the Redmi Watch 4 (designWidth 390). The aiot build reads sources from `src/`.

## Screens
- `pages/diagnostic`: Phase 0. Shows `diagnose()` results and the current bridge mode.
- `pages/home`: Home feed in a `<list>`. Reads `feed` from `@system.storage`, falls back to a sample item.
- `pages/player`: 16:9 area (390x220). Sends play/pause/next/prev through the bridge.

## Build
1. Run `scripts/sync-bridge.sh` after changing `interconnect-bridge/` (it copies the bridge into `src/lib/`).
2. From this folder: `aiot build`. Output: `dist/*.rpk`.

## Not done
- The player has no video. Vela has no documented video component, so MP4 playback is not implemented.
- Frames (`frame_chunk`) are saved to `internal://files/frame.jpg` and shown in the player. Audio (`audio_chunk`) is wrapped in a WAV and played via `@system.audio`. Both are UNVERIFIED on a watch: `<image>` with an internal:// path, and the audio src path.
- Mode B (Notify MediaSession) is a queue only. The transport is not implemented, so the queue is never drained. Dropped messages are counted in `status().dropped`.
- Rotating crown, T9 search, comments view and mini-player are NOT implemented. The crown API is not verified, and the watch's native input triggered handwriting, so T9 needs a custom keypad.
- Package identity: this app is `com.yt.watch`, but `/android-companion` is `com.watchai.youtubecompanion`. Notify routes by package, so one name must be chosen for both. Not changed here; needs a decision.
- Tested only in this session: the build passes. Not run on a Redmi Watch 4.
- Template syntax such as `onclick="open($item)"` with arguments is unverified in Vela.
