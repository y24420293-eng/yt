import storage from '@system.storage'
let audio = null; try { const _req = typeof require === 'function' ? require : null; if (_req) audio = _req('@system.audio'); } catch (e) {}import { send, status } from '../../lib/bridge.js'
import { MSG } from '../../lib/schema.js'
import { PATHS, subscribe, unsubscribe } from '../../lib/media.js'

export default {
  private: { title: '', channel: '', mode: '', frameSrc: '', playing: false, msg: '' },
  onInit() {
    this.mode = status().mode
    this.listener = (kind, path) => {
      if (kind === 'frame') this.frameSrc = path
      if (kind === 'audio') this.playAudio(path)
    }
    subscribe(this.listener)
    storage.get({
      key: 'current',
      default: '{}',
      success: (raw) => {
        let item = {}
        try { item = JSON.parse(raw) } catch (e) { item = {} }
        this.title = item.title || 'Nothing selected'
        this.channel = item.channel || ''
      },
    })
  },
  onDestroy() {
    unsubscribe(this.listener)
    try { audio.stop() } catch (e) { /* not playing */ }
  },
  playAudio(path) {
    try {
      audio.src = path
      audio.play()
      this.playing = true
      this.msg = ''
    } catch (e) {
      this.msg = "Can't play audio"
    }
  },
  sendCmd(action) {
    const ok = send({ type: MSG.CMD, action })
    const s = status()
    this.mode = s.mode + (ok ? '' : ' (not sent, ' + s.queued + ' queued)')
  },
  toggle() {
    if (this.playing) { try { audio.pause() } catch (e) {} this.playing = false } else { try { audio.play() } catch (e) {} this.playing = true }
    this.sendCmd(this.playing ? 'play' : 'pause')
  },
  next() { this.sendCmd('next') },
  prev() { this.sendCmd('prev') },
}
