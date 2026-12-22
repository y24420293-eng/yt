import { open } from './lib/bridge.js'
import { Reassembler } from './lib/chunker.js'

// Shared across pages. Video chunks are rebuilt here and stored in the app's file store.
export const reassembler = new Reassembler()

export default {
  onCreate() {
    open((msg) => {
      // Phase 0 only logs. Chunk storage and the player hookup come next.
      if (msg && msg.type === 'video_chunk') {
        const r = reassembler.accept(msg)
        if (r && r.error) console.log('chunk error: ' + r.error)
      }
    })
  },
  onDestroy() {},
}
