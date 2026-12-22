let interconnect = null;
try { const _req = typeof require === 'function' ? require : null; if (_req) interconnect = _req('@system.interconnect'); } catch (e) {}
// @system.interconnect wrapper with fallback and reconnect. Owner: Claude (branch claude-watch).
// UNVERIFIED against Vela docs: diagnosis(), getReadyState(), instance(), send(), onclose, error code 1006.
// Each call is guarded at runtime, so a wrong guess shows up in the diagnostic screen instead of crashing.
import { MSG, RECONNECT_BASE_MS, RECONNECT_MAX_MS } from './schema.js'

export const MODE = { NONE: 'none', INTERCONNECT: 'interconnect', FALLBACK: 'mediasession' }
const FALLBACK_QUEUE_MAX = 50

const state = {
  mode: MODE.NONE,
  connection: null,
  onMessage: null,
  fallbackQueue: [],
  fallbackDropped: 0, // messages removed from the full queue (visible in status())
  lastError: '',
  attempts: 0, // reconnect attempts since the last successful open
  reconnectTimer: null,
  opening: false,
}

function errText(e) {
  if (!e) return 'unknown'
  return (e.code !== undefined ? 'code ' + e.code + ': ' : '') + (e.message || String(e))
}

// Error 1006 (abnormal closure) or any disconnect wording, from a thrown error, a fail callback or a close event.
export function isDisconnect(code, text) {
  if (Number(code) === 1006) return true
  return /1006|disconnect|closed|not connected|abnormal/i.test(String(text || ''))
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

// Opens Mode A when the firmware reports ready, otherwise Mode B. onMessage receives parsed objects.
export function open(onMessage, retry = false) {
  if (onMessage) state.onMessage = onMessage
  cancelReconnect()
  closeConnection()
  // A failed open during a reconnect keeps retrying with backoff instead of stopping at Mode B.
  const fail = (reason) => {
    const mode = useFallback(reason)
    if (retry) scheduleReconnect()
    return mode
  }
  const info = diagnose()
  if (!info.hasModule || !info.hasInstance || info.readyStatus !== 1) {
    return fail(info.error || 'interconnect not ready (status ' + info.readyStatus + ')')
  }
  let conn = null
  try {
    conn = interconnect.instance()
  } catch (e) {
    return fail((isDisconnect(e && e.code, errText(e)) ? 'error 1006: ' : '') + errText(e))
  }
  // Guard before assigning anything: the object may be missing or partial on some firmwares.
  if (!conn || typeof conn !== 'object' || typeof conn.send !== 'function') {
    return fail('connection object has no send()')
  }
  conn.onopen = () => {
    state.attempts = 0 // successful open resets backoff
    state.lastError = ''
    state.mode = MODE.INTERCONNECT
  }
  conn.onmessage = (e) => {
    const msg = parse(e && e.data !== undefined ? e.data : e)
    if (msg && state.onMessage) state.onMessage(msg)
  }
  conn.onclose = (e) => onLost(e && e.code, errText(e))
  conn.onerror = (e) => onLost(e && e.code, errText(e))
  state.connection = conn
  state.mode = MODE.INTERCONNECT
  state.lastError = ''
  return state.mode
}

function closeConnection() {
  const c = state.connection
  state.connection = null
  if (c) {
    c.onopen = null
    c.onmessage = null
    c.onclose = null
    c.onerror = null
  }
}

function onLost(code, text) {
  if (state.mode !== MODE.INTERCONNECT) return
  state.lastError = (isDisconnect(code, text) ? 'disconnected (1006): ' : 'lost: ') + text
  closeConnection()
  scheduleReconnect()
}

// Exponential backoff: 1s, 2s, 4s ... capped at 30s. Resets when a connection opens.
function scheduleReconnect() {
  if (state.reconnectTimer) return
  const delay = Math.min(RECONNECT_MAX_MS, RECONNECT_BASE_MS * Math.pow(2, state.attempts))
  state.attempts++
  state.mode = MODE.FALLBACK
  state.reconnectTimer = setTimeout(() => {
    state.reconnectTimer = null
    open(null, true)
  }, delay)
}

function cancelReconnect() {
  if (state.reconnectTimer) {
    clearTimeout(state.reconnectTimer)
    state.reconnectTimer = null
  }
}

function useFallback(reason) {
  state.mode = MODE.FALLBACK
  closeConnection()
  state.lastError = reason
  return state.mode
}

function parse(raw) {
  if (typeof raw === 'string') {
    try { return JSON.parse(raw) } catch (e) { return null }
  }
  return raw && typeof raw === 'object' ? raw : null
}

// Mode A: sends over the interconnect. A fail callback that reports a disconnect starts a reconnect.
// Returns true only when the transport accepted the message; a later failure is reported through lastError and reconnect.
// Mode B: queues the message for the Notify MediaSession bridge (not yet drained, see README).
export function send(msg) {
  const conn = state.connection
  if (state.mode === MODE.INTERCONNECT && conn && typeof conn.send === 'function') {
    try {
      conn.send({
        data: JSON.stringify(msg),
        fail: (code, text) => {
          state.lastError = 'send failed ' + code + ' ' + text
          if (isDisconnect(code, text)) onLost(code, text)
        },
      })
      return true
    } catch (e) {
      onLost(e && e.code, errText(e))
    }
  }
  if (state.fallbackQueue.length >= FALLBACK_QUEUE_MAX) {
    state.fallbackQueue.shift()
    state.fallbackDropped++
  }
  state.fallbackQueue.push(msg)
  return false
}

export function status() {
  return {
    mode: state.mode,
    lastError: state.lastError,
    queued: state.fallbackQueue.length,
    dropped: state.fallbackDropped,
    attempts: state.attempts,
    reconnecting: !!state.reconnectTimer,
  }
}

export { MSG }
