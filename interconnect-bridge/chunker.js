// Base64 encoding, chunking, a fixed-size ring buffer and a reassembler. Owner: Claude.
import { CHUNK_BYTES, CHUNK_TYPES, MAX_BUFFER_BYTES, MAX_PARTS, MAX_PAYLOAD_CHARS, MAX_PENDING_TRANSFERS, PROTOCOL_VERSION, TRANSFER_TIMEOUT_MS } from './schema.js'

const B64_RE = /^[A-Za-z0-9+/_-]*={0,2}$/

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

export function encodeBase64(u8) {
  let out = ''
  for (let i = 0; i < u8.length; i += 3) {
    const a = u8[i]
    const b = i + 1 < u8.length ? u8[i + 1] : 0
    const c = i + 2 < u8.length ? u8[i + 2] : 0
    out += B64[a >> 2] + B64[((a & 3) << 4) | (b >> 4)]
    out += i + 1 < u8.length ? B64[((b & 15) << 2) | (c >> 6)] : '='
    out += i + 2 < u8.length ? B64[c & 63] : '='
  }
  return out
}

// Accepts standard and URL-safe base64 with or without padding.
export function decodeBase64(str) {
  let s = String(str).replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/')
  const rem = s.length % 4
  if (rem) s += '==='.slice(0, 4 - rem)
  const len = s.length
  let outLen = Math.floor((3 * len) / 4) - (s.charAt(len - 1) === '=') - (s.charAt(len - 2) === '=')
  const out = new Uint8Array(outLen)
  let o = 0
  for (let i = 0; i < len; i += 4) {
    const a = B64.indexOf(s.charAt(i))
    const b = B64.indexOf(s.charAt(i + 1))
    const c = s.charAt(i + 2) === '=' ? -1 : B64.indexOf(s.charAt(i + 2))
    const d = s.charAt(i + 3) === '=' ? -1 : B64.indexOf(s.charAt(i + 3))
    if (o < outLen) out[o++] = (a << 2) | (b >> 4)
    if (o < outLen) out[o++] = ((b & 15) << 4) | (c >> 2)
    if (o < outLen) out[o++] = ((c & 3) << 6) | d
  }
  return out
}

// Split bytes into { v, type, id, index, total, payload } messages (same shape as WatchPacketizer.kt).
export function splitIntoMessages(type, id, u8, chunkBytes = CHUNK_BYTES) {
  const total = Math.max(1, Math.ceil(u8.length / chunkBytes))
  const msgs = []
  for (let index = 0; index < total; index++) {
    const part = u8.subarray(index * chunkBytes, Math.min(u8.length, (index + 1) * chunkBytes))
    msgs.push({ v: PROTOCOL_VERSION, type, id: String(id), index, total, payload: encodeBase64(part) })
  }
  return msgs
}

// Fixed-capacity ring buffer. Writes past capacity overwrite the oldest bytes.
export class RingBuffer {
  constructor(capacity = MAX_BUFFER_BYTES) {
    this.cap = capacity
    this.buf = new Uint8Array(capacity)
    this.head = 0 // next write position
    this.size = 0
  }

  write(src) {
    let s = src
    if (s.length >= this.cap) {
      s = s.subarray(s.length - this.cap)
      this.buf.set(s, 0)
      this.head = 0
      this.size = this.cap
      return
    }
    const first = Math.min(s.length, this.cap - this.head)
    this.buf.set(s.subarray(0, first), this.head)
    if (first < s.length) this.buf.set(s.subarray(first), 0)
    this.head = (this.head + s.length) % this.cap
    this.size = Math.min(this.cap, this.size + s.length)
  }

  // Returns the stored bytes in write order.
  readAll() {
    const out = new Uint8Array(this.size)
    const start = (this.head - this.size + this.cap) % this.cap
    for (let i = 0; i < this.size; i++) out[i] = this.buf[(start + i) % this.cap]
    return out
  }

  clear() {
    this.head = 0
    this.size = 0
  }
}

// Rebuilds transfers from chunk messages. Drops partial transfers that break the limits.
export class Reassembler {
  constructor(maxBytes = MAX_BUFFER_BYTES, timeoutMs = TRANSFER_TIMEOUT_MS) {
    this.maxBytes = maxBytes
    this.timeoutMs = timeoutMs
    this.pending = {} // id -> { total, parts, got, bytes }
    this.pendingCount = 0
    this.dropped = [] // recently dropped ids; late chunks for them are ignored
  }

  // Returns { done: Uint8Array, type, id } when a transfer completes, { error } on a bad message, or null while waiting.
  accept(msg) {
    this.evictStale()
    if (!msg || CHUNK_TYPES.indexOf(msg.type) === -1) return null
    if (msg.v !== PROTOCOL_VERSION) return { error: 'unsupported protocol version ' + msg.v }
    const id = msg.type + ':' + String(msg.id)
    const index = Number(msg.index)
    const total = Number(msg.total)
    if (!Number.isInteger(index) || !Number.isInteger(total) || total < 1 || total > MAX_PARTS || index < 0 || index >= total) {
      return { error: 'bad chunk header' }
    }
    if (typeof msg.payload !== 'string') return { error: 'missing payload' }
    // Check size and alphabet BEFORE decoding, so a bad packet cannot allocate memory.
    if (msg.payload.length > MAX_PAYLOAD_CHARS) return { error: 'payload too large' }
    if (!B64_RE.test(msg.payload)) return { error: 'invalid base64' }
    const estimated = Math.floor((msg.payload.length * 3) / 4)
    let t = this.pending[id]
    if (!t) {
      if (this.dropped.indexOf(id) !== -1) return null
      if (this.pendingCount >= MAX_PENDING_TRANSFERS) return { error: 'too many transfers pending' }
      t = this.pending[id] = { total, parts: new Array(total), got: 0, bytes: 0, started: Date.now() }
      this.pendingCount++
    }
    if (t.total !== total) return this.drop(id, 'total changed mid-transfer')
    if (t.parts[index]) return null // duplicate, ignore
    if (t.bytes + estimated > this.maxBytes) return this.drop(id, 'transfer exceeds buffer cap')
    const part = decodeBase64(msg.payload)
    t.bytes += part.length
    if (t.bytes > this.maxBytes) return this.drop(id, 'transfer exceeds buffer cap')
    t.parts[index] = part
    t.got++
    if (t.got < t.total) return null
    let len = 0
    for (const p of t.parts) len += p.length
    const out = new Uint8Array(len)
    let o = 0
    for (const p of t.parts) { out.set(p, o); o += p.length }
    delete this.pending[id]
    this.pendingCount--
    return { done: out, type: msg.type, id: String(msg.id) }
  }

  // Drops partial transfers that stopped arriving. Also called on a timer (see app.js), so idle memory is freed too.
  evictStale() {
    const now = Date.now()
    for (const id of Object.keys(this.pending)) {
      if (now - this.pending[id].started > this.timeoutMs) this.drop(id, 'timed out')
    }
  }

  drop(id, reason) {
    if (this.pending[id]) {
      delete this.pending[id]
      this.pendingCount--
    }
    this.dropped.push(id)
    if (this.dropped.length > 16) this.dropped.shift()
    return { error: reason }
  }
}
