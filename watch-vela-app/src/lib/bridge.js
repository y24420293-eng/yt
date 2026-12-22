// Phase 0 safe stub. Native interconnect is deliberately not loaded on startup.
export const MODE = { NONE: 'none', INTERCONNECT: 'interconnect', FALLBACK: 'mediasession' }

export function diagnose() {
  return {
    hasModule: false,
    hasInstance: false,
    hasDiagnosis: false,
    hasGetReadyState: false,
    diagnosis: null,
    readyState: null,
    readyStatus: null,
    error: 'disabled during Phase 0 boot validation'
  }
}

export function open() {
  return MODE.NONE
}

export function send() {
  return false
}

export function status() {
  return {
    mode: MODE.NONE,
    lastError: 'Native transport disabled during Phase 0 boot validation',
    queued: 0,
    dropped: 0,
    attempts: 0,
    reconnecting: false
  }
}

export const MSG = {
  VIDEO_CHUNK: 'video_chunk',
  FRAME_CHUNK: 'frame_chunk',
  AUDIO_CHUNK: 'audio_chunk',
  CMD: 'cmd',
  META: 'meta'
}
