// @system.interconnect wrapper with a fallback to Mode B. Owner: Claude (branch claude-watch).
// UNVERIFIED against Vela docs: diagnosis(), getReadyState(), instance(), send(), error code 1006.
// Each guess is checked at runtime, so a wrong guess shows up in the diagnostic screen instead of crashing.
import interconnect from '@system.interconnect'
import { MSG } from './schema.js'

export const MODE = { NONE: 'none', INTERCONNECT: 'interconnect', FALLBACK: 'mediasession' }
const FALLBACK_QUEUE_MAX = 50

const state = {
  mode: MODE.NONE,
  connection: null,
  onMessage: null,
  fallbackQueue: [],
  lastError: '',
}

function errText(e) {
  if (!e) return 'unknown'
  return (e.code !== undefined ? 'code ' + e.code + ': ' : '') + (e.message || String(e))
}

function is1006(e) {
  return !!e && (e.code === 1006 || String(e.message || e).indexOf('1006') !== -1)
}

function readyStatus(readyState) {
  return readyState && typeof readyState === 'object' ? readyState.status : readyState
}

export function diagnose() {
  const info = {
    hasModule: !!interconnect,
    hasInstance: false,
    hasDiagnosis: false,
    hasGetReadyState: false,
    diagnosis: null,
    readyState: null,
    readyStatus: undefined,
    error: '',
  }
  if (!interconnect) {
    info.error = 'module @system.interconnect is missing'
    return info
  }
  info.hasInstance = typeof interconnect.instance === 'function'
  info.hasDiagnosis = typeof interconnect.diagnosis === 'function'
  info.hasGetReadyState = typeof interconnect.getReadyState === 'function'
  try {
    if (info.hasDiagnosis) info.diagnosis = interconnect.diagnosis()
  } catch (e) {
    info.diagnosis = 'threw: ' + errText(e)
  }
  try {
    if (info.hasGetReadyState) info.readyState = interconnect.getReadyState()
  } catch (e) {
    info.readyState = 'threw: ' + errText(e)
  }
  info.readyStatus = readyStatus(info.readyState)
  return info
}

// Opens Mode A when the firmware reports ready, otherwise Mode B. onMessage gets parsed objects.
export function open(onMessage) {
  state.onMessage = onMessage
  const info = diagnose()
  if (!info.hasModule || !info.hasInstance || info.readyStatus !== 1) {
    return useFallback(info.error || 'interconnect not ready (status ' + info.readyStatus + ')')
  }
  try {
    const conn = interconnect.instance()
    conn.onmessage = (e) => {
      const msg = parse(e && e.data !== undefined ? e.data : e)
      if (msg && state.onMessage) state.onMessage(msg)
    }
    state.connection = conn
    state.mode = MODE.INTERCONNECT
    state.lastError = ''
  } catch (e) {
    // Error 1006 and any other open failure both fall back to Mode B.
    return useFallback((is1006(e) ? 'error 1006: ' : '') + errText(e))
  }
  return state.mode
}

function useFallback(reason) {
  state.mode = MODE.FALLBACK
  state.connection = null
  state.lastError = reason
  return state.mode
}

function parse(raw) {
  if (typeof raw === 'string') {
    try { return JSON.parse(raw) } catch (e) { return null }
  }
  return raw && typeof raw === 'object' ? raw : null
}

// Sends an object. Mode A sends over the interconnect. Mode B queues it for the Notify MediaSession bridge.
export function send(msg) {
  if (state.mode === MODE.INTERCONNECT && state.connection) {
    try {
      state.connection.send({
        data: JSON.stringify(msg),
        fail: (code, text) => { state.lastError = 'send failed ' + code + ' ' + text },
      })
      return true
    } catch (e) {
      useFallback('send threw: ' + errText(e))
    }
  }
  // Mode B transport is not implemented on the watch yet. Messages wait here, capped, so memory stays bounded.
  if (state.fallbackQueue.length >= FALLBACK_QUEUE_MAX) state.fallbackQueue.shift()
  state.fallbackQueue.push(msg)
  return false
}

export function status() {
  return {
    mode: state.mode,
    lastError: state.lastError,
    queued: state.fallbackQueue.length,
  }
}

export { MSG }
