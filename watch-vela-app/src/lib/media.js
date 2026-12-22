// Media storage helpers. Audio playback is intentionally disabled during Phase 0.
import file from '@system.file'

export const PATHS = {
  frame: 'internal://files/frame.jpg',
  audio: 'internal://files/audio.wav'
}

const listeners = []
export function subscribe(fn) { listeners.push(fn) }
export function unsubscribe(fn) {
  const i = listeners.indexOf(fn)
  if (i !== -1) listeners.splice(i, 1)
}
function emit(kind, path) {
  listeners.slice().forEach(function (fn) { fn(kind, path) })
}
function write(path, bytes, kind, onDone) {
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
  file.writeArrayBuffer({
    uri: path,
    buffer: buffer,
    position: 0,
    append: false,
    success: function () {
      emit(kind, path)
      if (onDone) onDone(true)
    },
    fail: function (code, text) {
      console.log('write ' + kind + ' failed ' + code + ' ' + text)
      if (onDone) onDone(false)
    }
  })
}
export function saveFrame(bytes) { write(PATHS.frame, bytes, 'frame') }
export function saveAudio(bytes) { write(PATHS.audio, bytes, 'audio') }
