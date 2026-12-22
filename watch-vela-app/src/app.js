// Phase 0: bare-metal boot. No optional native modules, timers, or app imports.
export default {
  onCreate: function () {
    console.log('YT Watch Phase 0: BOOT OK')
  },
  onDestroy: function () {}
}
