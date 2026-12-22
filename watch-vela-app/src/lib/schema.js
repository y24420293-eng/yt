// Shared constants and message schema. Owner: Claude (branch claude-watch).
// ChatGPT's companion must use the same field names and types.

// Wire format (matches android-companion WatchPacketizer.kt):
//   { v: 1, type, id, index, total, payload: <base64 bytes> }
export const PROTOCOL_VERSION = 1

export const MSG = {
  VIDEO_CHUNK: 'video_chunk', // reserved for a future video payload
  FRAME_CHUNK: 'frame_chunk', // 390x220 JPEG frame
  AUDIO_CHUNK: 'audio_chunk', // mono 16 kHz PCM16
  CMD: 'cmd', // phone -> watch control; { type, action: 'play' | 'pause' | 'next' | 'prev' }
  META: 'meta', // { type, title, channel, duration }
}

export const CHUNK_TYPES = [MSG.VIDEO_CHUNK, MSG.FRAME_CHUNK, MSG.AUDIO_CHUNK]

// Must match WatchPacketizer's default (3000 raw bytes, about 4 KB base64 per message).
// The interconnect payload limit is UNVERIFIED; ChatGPT's comment says keep each message under 5 KiB.
export const CHUNK_BYTES = 3000

// Hard cap for the watch's video buffer. Keep below the 32 MB active-RAM target.
export const MAX_BUFFER_BYTES = 8 * 1024 * 1024

// Maximum concurrent partial transfers and parts per transfer.
export const MAX_PENDING_TRANSFERS = 4
export const MAX_PARTS = 4096

// A partial transfer is dropped if its remaining chunks do not arrive within this time.
export const TRANSFER_TIMEOUT_MS = 15000

// Largest base64 payload accepted per chunk. 3000 raw bytes encode to 4000 chars, plus padding slack.
export const MAX_PAYLOAD_CHARS = 4100

// Reconnect backoff for Mode A (ms).
export const RECONNECT_BASE_MS = 1000
export const RECONNECT_MAX_MS = 30000
export const SWEEP_INTERVAL_MS = 5000

// Mode A frames are 390x220 (the Mode A design target from AGENTS.md).
export const FRAME = { w: 390, h: 220 }
