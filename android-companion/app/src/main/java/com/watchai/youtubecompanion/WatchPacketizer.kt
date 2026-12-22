package com.watchai.youtubecompanion

import org.json.JSONObject
import java.util.UUID

/** Protocol v1 sender. Retries the entire transfer with the same id so receiver deduplication is safe. */
class WatchPacketizer(private val bridge: NotifyWearableBridge, private val watchPackage: String) {
    enum class Type(val wire: String) {
        VIDEO_CHUNK("video_chunk"),
        FRAME_CHUNK("frame_chunk"),
        AUDIO_CHUNK("audio_chunk")
    }

    fun send(type: Type, bytes: ByteArray, chunkBytes: Int = DEFAULT_CHUNK_BYTES, retries: Int = DEFAULT_RETRIES): Boolean {
        require(chunkBytes in 1..MAX_CHUNK_BYTES) { "chunkBytes out of range" }
        require(retries in 0..MAX_RETRIES) { "retries out of range" }
        if (bytes.isEmpty() || watchPackage.isBlank()) return false

        val id = UUID.randomUUID().toString()
        val total = (bytes.size + chunkBytes - 1) / chunkBytes
        repeat(retries + 1) {
            var complete = true
            for (index in 0 until total) {
                val from = index * chunkBytes
                val to = minOf(bytes.size, from + chunkBytes)
                val encoded = android.util.Base64.encodeToString(
                    bytes.copyOfRange(from, to), android.util.Base64.NO_WRAP
                )
                val packet = JSONObject()
                    .put("v", PROTOCOL_VERSION)
                    .put("type", type.wire)
                    .put("id", id)
                    .put("index", index)
                    .put("total", total)
                    .put("payload", encoded)
                    .toString()
                    .toByteArray(Charsets.UTF_8)
                if (!bridge.send(watchPackage, packet)) {
                    complete = false
                    break
                }
            }
            if (complete) return true
        }
        return false
    }

    companion object {
        const val PROTOCOL_VERSION = 1
        const val DEFAULT_CHUNK_BYTES = 3_000
        private const val MAX_CHUNK_BYTES = 3_000
        private const val DEFAULT_RETRIES = 2
        private const val MAX_RETRIES = 3
    }
}
