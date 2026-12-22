import router from '@system.router'
import storage from '@system.storage'

const SAMPLE = [{ id: 'sample-1', title: 'Sample video', channel: 'Sample', duration: '3:20' }]

export default {
  private: { items: [] },
  onInit() {
    storage.get({
      key: 'feed',
      default: '[]',
      success: (raw) => {
        let list = []
        try { list = JSON.parse(raw) } catch (e) { list = [] }
        this.items = list && list.length ? list : SAMPLE
      },
      fail: () => { this.items = SAMPLE },
    })
  },
  open(item) {
    storage.set({
      key: 'current',
      value: JSON.stringify(item),
      complete: () => router.push({ uri: '/player' }),
    })
  },
}
