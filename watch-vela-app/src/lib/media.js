let audio = null;
try { const _req = typeof require === 'function' ? require : null; if (_req) audio = _req('@system.audio'); } catch (e) {}
// Stores completed frames and audio on the watch and tells the player to refresh. Owner: Claude.
import file from '@system.file'

export const PATHS = {
  frame: 'internal://files/frame.jpg',
  audio: 'internal://files/audio.wav',
}

const listeners = []
export function subscribe(fn) { listeners.push(fn) }
export function unsubscribe(fn) {
  const i = listeners.indexOf(fn)
  if (i !== -1) listeners.splice(i, 1)
}
function emit(kind, path) { listeners.slice().forEach((fn) => fn(kind, path)) }

// Writes bytes to a fixed path, replacing the previous file.
function write(path, bytes, kind, onDone) {
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
  file.writeArrayBuffer({
    uri: path,
    buffer,
    position: 0,
    append: false,
    success: () => { emit(kind, path); if (onDone) onDone(true) },
    fail: (code, text) => { console.log('write ' + kind + ' failed ' + code + ' ' + text); if (onDone) onDone(false) },
  })
}

export function saveFrame(jpegBytes) {
  write(PATHS.frame, jpegBytes, 'frame')
}

// Wraps mono 16 kHz PCM16 in a WAV header so the audio module can play it.
export function wavFromPcm16(pcm, rate = 16000) {
  const out = new Uint8Array(44 + pcm.length)
  const dv = new DataView(out.buffer)
  const str = (o, s) => { for (let i = 0; i < s.length; i++) out[o + i] = s.charCodeAt(i) }
  str(0, 'RIFF'); dv.setUint32(4, 36 + pcm.length, true); str(8, 'WAVE')
  str(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true)
  dv.setUint32(24, rate, true); dv.setUint32(28, rate * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true)
  str(36, 'data'); dv.setUint32(40, pcm.length, true)
  out.set(pcm, 44)
  return out
}

export function saveAudio(pcm16) {
  write(PATHS.audio, wavFromPcm16(pcm16), 'audio')
}
