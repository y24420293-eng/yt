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
- Rotating crown is not wired. The event API is not verified.
- The player has no video. Vela has no documented video component, so MP4 playback is not implemented.
- Chunks are received and reassembled in `app.js`, but they are not yet saved or played.
- Mode B (Notify MediaSession) is a queue only. The transport is not implemented.
- Tested only in this session: the build passes. Not run on a Redmi Watch 4.
- Template syntax such as `onclick="open($item)"` with arguments is unverified in Vela.
