import router from '@system.router'
import { diagnose, status } from '../../lib/bridge.js'

export default {
  private: { lines: [] },
  onInit() {
    const info = diagnose()
    const st = status()
    const fmt = (v) => (v === undefined || v === null ? 'n/a' : typeof v === 'object' ? JSON.stringify(v) : String(v))
    this.lines = [
      'Module: ' + (info.hasModule ? 'yes' : 'no'),
      'instance(): ' + (info.hasInstance ? 'yes' : 'no'),
      'diagnosis(): ' + (info.hasDiagnosis ? fmt(info.diagnosis) : 'missing'),
      'getReadyState(): ' + (info.hasGetReadyState ? fmt(info.readyState) : 'missing'),
      'Mode: ' + st.mode,
      info.error ? 'Note: ' + info.error : '',
    ].filter((s) => s !== '')
  },
  next() {
    router.push({ uri: '/home' })
  },
}
