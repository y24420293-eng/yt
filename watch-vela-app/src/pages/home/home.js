import router from '@system.router'

const SAMPLE = [{ id: 'sample-1', title: 'Sample video', channel: 'Sample', duration: '3:20' }]

export default {
  private: { items: SAMPLE },
  open: function () {
    router.push({ uri: '/player' })
  }
}
