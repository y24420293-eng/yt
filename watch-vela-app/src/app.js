import { open } from './lib/bridge.js'
import { Reassembler } from './lib/chunker.js'
import { SWEEP_INTERVAL_MS } from './lib/schema.js'
import { saveFrame, saveAudio } from './lib/media.js'

// One reassembler for all media types. Frames and audio are handed to media.js when complete.
const reassembler = new Reassembler()
let sweeper = null

function onMessage(msg) {
  const r = reassembler.accept(msg)
  if (!r) return
  if (r.error) { console.log('chunk error: ' + r.error); return }
  if (r.type === 'frame_chunk') saveFrame(r.done)
  else if (r.type === 'audio_chunk') saveAudio(r.done)
  // video_chunk: reserved, no playback path yet.
}

export default {
  onCreate() {
    open(onMessage)
    // Timer-based eviction, so partial transfers are freed even when no packets arrive.
    sweeper = setInterval(() => reassembler.evictStale(), SWEEP_INTERVAL_MS)
  },
  onDestroy() {
    if (sweeper) clearInterval(sweeper)
    sweeper = null
  },
}
