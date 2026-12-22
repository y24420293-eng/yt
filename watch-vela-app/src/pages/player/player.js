import storage from '@system.storage'
import { send, status } from '../../lib/bridge.js'
import { MSG } from '../../lib/schema.js'

export default {
  private: { title: '', channel: '', mode: '' },
  onInit() {
    this.mode = status().mode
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
  cmd(action) {
    send({ type: MSG.CMD, action })
    this.mode = status().mode + (status().queued ? ' (' + status().queued + ' queued)' : '')
  },
}
