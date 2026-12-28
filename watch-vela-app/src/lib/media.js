// Phase 0 media stub: no system.file or system.audio native modules are loaded.
const listeners = []
export function subscribe(fn) { listeners.push(fn) }
export function unsubscribe(fn) {
  const i = listeners.indexOf(fn)
  if (i !== -1) listeners.splice(i, 1)
}
function emit(kind, value) {
  listeners.slice().forEach(function (fn) { fn(kind, value) })
}
export function saveFrame(bytes) {
  emit('frame', bytes)
}
export function saveAudio(bytes) {
  emit('audio', bytes)
}
