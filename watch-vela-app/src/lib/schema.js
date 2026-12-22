// Shared constants and message schema. Owner: Claude (branch claude-watch).
// ChatGPT's companion must use the same field names and types.

export const MSG = {
  CHUNK: 'video_chunk', // { type, id, index, total, size, data: base64 }
  META: 'video_meta', // { type, id, title, channel, duration }
  CMD: 'cmd', // { type, action: 'play' | 'pause' | 'next' | 'prev' }
  PING: 'ping',
}

// Base64 of CHUNK_BYTES is about 4 KB per message. The interconnect payload limit is UNVERIFIED.
export const CHUNK_BYTES = 3072

// Hard cap for the watch's video buffer. Keep below the 32 MB active-RAM target.
export const MAX_BUFFER_BYTES = 8 * 1024 * 1024

// Maximum concurrent partial transfers and parts per transfer.
export const MAX_PENDING_TRANSFERS = 4
export const MAX_PARTS = 4096

// Mode A frames are 390x220 (the Mode A design target from AGENTS.md).
export const FRAME = { w: 390, h: 220 }
