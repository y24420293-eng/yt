import storage from '@system.storage'
import { send, status } from '../../lib/bridge.js'
import { MSG } from '../../lib/schema.js'
import { PATHS, subscribe, unsubscribe } from '../../lib/media.js'

export default {
  private: { title: '', channel: '', mode: '', frameSrc: '', playing: false, msg: '' },
  onInit: function () {
    this.mode = status().mode
    this.listener = (kind, path) => {
      if (kind === 'frame') this.frameSrc = path
      if (kind === 'audio') this.msg = 'Audio playback is disabled in Phase 0'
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
      }
    })
  },
  onDestroy: function () {
    unsubscribe(this.listener)
  },
  playAudio: function () {
    this.msg = 'Audio playback is disabled in Phase 0'
  },
  sendCmd: function (action) {
    const ok = send({ type: MSG.CMD, action: action })
    const s = status()
    this.mode = s.mode + (ok ? '' : ' (transport disabled)')
  },
  toggle: function () {
    this.playing = !this.playing
    this.sendCmd(this.playing ? 'play' : 'pause')
  },
  next: function () { this.sendCmd('next') },
  prev: function () { this.sendCmd('prev') }
}
