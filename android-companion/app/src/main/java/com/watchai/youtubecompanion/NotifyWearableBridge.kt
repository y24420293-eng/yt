package com.watchai.youtubecompanion

/**
 * Boundary for Notify for Xiaomi's custom xms-wearable-lib_1.4_release.aar.
 *
 * Do not substitute the stock Xiaomi SDK. The Notify AAR's actual public API
 * must be inspected before implementing this interface. No class or method
 * names are guessed here.
 */
interface NotifyAarTransport {
    fun connect(): Boolean
    fun send(targetPackage: String, payload: ByteArray): Boolean
    fun setListener(listener: ((ByteArray) -> Unit)?)
    fun close()
}

class NotifyWearableBridge(
    private val transport: NotifyAarTransport? = null
) {
    fun diagnose(): String {
        if (transport == null) {
            return "Notify custom AAR adapter is not bound. Add xms-wearable-lib_1.4_release.aar and implement NotifyAarTransport against its verified API."
        }
        return runCatching {
            if (transport.connect()) "Notify transport connected" else "Notify transport did not connect"
        }.getOrElse { "Notify transport error: ${it.message ?: it.javaClass.simpleName}" }
    }

    fun listen(onPacket: (ByteArray) -> Unit): Boolean {
        val active = transport ?: return false
        return runCatching {
            active.setListener { bytes -> if (bytes.isNotEmpty()) onPacket(bytes) }
            true
        }.getOrDefault(false)
    }

    fun send(targetPackage: String, bytes: ByteArray): Boolean {
        if (targetPackage.isBlank() || bytes.isEmpty()) return false
        val active = transport ?: return false
        return runCatching { active.send(targetPackage, bytes) }.getOrDefault(false)
    }

    fun close() {
        runCatching { transport?.setListener(null) }
        runCatching { transport?.close() }
    }
}
