package com.watchai.youtubecompanion

import org.json.JSONObject
import java.util.UUID

/** Small JSON/base64 transport frames; keep each XMS message below 5 KiB. */
class WatchPacketizer(private val bridge: NotifyWearableBridge, private val watchPackage: String) {
    fun send(kind: String, bytes: ByteArray, chunkBytes: Int = 3_000): Boolean {
        if (bytes.isEmpty()) return false
        val id = UUID.randomUUID().toString()
        val total = (bytes.size + chunkBytes - 1) / chunkBytes
        for (index in 0 until total) {
            val from = index * chunkBytes
            val to = minOf(bytes.size, from + chunkBytes)
            val encoded = android.util.Base64.encodeToString(bytes.copyOfRange(from, to), android.util.Base64.NO_WRAP)
            val packet = JSONObject()
                .put("v", 1).put("type", kind).put("id", id)
                .put("index", index).put("total", total).put("payload", encoded)
                .toString().toByteArray(Charsets.UTF_8)
            if (!bridge.send(watchPackage, packet)) return false
        }
        return true
    }
}
