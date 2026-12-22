// Base64 encoding, chunking, a fixed-size ring buffer and a reassembler. Owner: Claude.
import { CHUNK_BYTES, MAX_BUFFER_BYTES, MAX_PARTS, MAX_PENDING_TRANSFERS, MSG } from './schema.js'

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

// Split bytes into { type, id, index, total, size, data } messages.
export function splitIntoMessages(id, u8, chunkBytes = CHUNK_BYTES) {
  const total = Math.max(1, Math.ceil(u8.length / chunkBytes))
  const msgs = []
  for (let index = 0; index < total; index++) {
    const part = u8.subarray(index * chunkBytes, Math.min(u8.length, (index + 1) * chunkBytes))
    msgs.push({ type: MSG.CHUNK, id, index, total, size: part.length, data: encodeBase64(part) })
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
  constructor(maxBytes = MAX_BUFFER_BYTES) {
    this.maxBytes = maxBytes
    this.pending = {} // id -> { total, parts, got, bytes }
    this.pendingCount = 0
  }

  // Returns { done: Uint8Array } when a transfer completes, { error } on a bad message, or null while waiting.
  accept(msg) {
    if (!msg || msg.type !== MSG.CHUNK) return null
    const id = String(msg.id)
    const index = Number(msg.index)
    const total = Number(msg.total)
    if (!Number.isInteger(index) || !Number.isInteger(total) || total < 1 || total > MAX_PARTS || index < 0 || index >= total) {
      return { error: 'bad chunk header' }
    }
    let t = this.pending[id]
    if (!t) {
      if (this.pendingCount >= MAX_PENDING_TRANSFERS) return { error: 'too many transfers pending' }
      t = this.pending[id] = { total, parts: new Array(total), got: 0, bytes: 0 }
      this.pendingCount++
    }
    if (t.total !== total) return this.drop(id, 'total changed mid-transfer')
    if (t.parts[index]) return null // duplicate, ignore
    const part = decodeBase64(msg.data || '')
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
    return { done: out, id }
  }

  drop(id, reason) {
    if (this.pending[id]) {
      delete this.pending[id]
      this.pendingCount--
    }
    return { error: reason }
  }
}
