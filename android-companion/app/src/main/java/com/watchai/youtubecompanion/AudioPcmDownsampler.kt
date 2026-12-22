package com.watchai.youtubecompanion

import android.media.MediaCodec
import android.media.MediaExtractor
import android.media.MediaFormat
import java.io.ByteArrayOutputStream
import java.nio.ByteOrder
import kotlin.math.floor

/** Decodes a bounded remote segment and resamples it to mono 16 kHz PCM16 little-endian. */
class AudioPcmDownsampler {
    fun decode(url: String, startMs: Long = 0, durationMs: Long = 1_500): ByteArray? {
        require(startMs >= 0 && durationMs in 1..1_500) { "Audio segment must be at most 1.5 seconds" }
        val extractor = MediaExtractor()
        var codec: MediaCodec? = null
        return try {
            extractor.setDataSource(url, emptyMap())
            val track = (0 until extractor.trackCount).firstOrNull {
                extractor.getTrackFormat(it).getString(MediaFormat.KEY_MIME)?.startsWith("audio/") == true
            } ?: return null
            extractor.selectTrack(track)
            val inputFormat = extractor.getTrackFormat(track)
            val mime = inputFormat.getString(MediaFormat.KEY_MIME) ?: return null
            val sampleRate = inputFormat.getInteger(MediaFormat.KEY_SAMPLE_RATE)
            val channels = inputFormat.getInteger(MediaFormat.KEY_CHANNEL_COUNT).coerceIn(1, 8)
            codec = MediaCodec.createDecoderByType(mime)
            codec.configure(inputFormat, null, null, 0)
            codec.start()
            extractor.seekTo(startMs * 1_000, MediaExtractor.SEEK_TO_CLOSEST_SYNC)

            val capacity = (sampleRate.toLong() * durationMs / 1_000 + sampleRate).toInt().coerceAtLeast(1)
            val samples = ShortArray(capacity)
            var sampleCount = 0
            val info = MediaCodec.BufferInfo()
            var inputDone = false
            var outputDone = false
            val stopUs = (startMs + durationMs) * 1_000

            while (!outputDone && sampleCount < capacity) {
                if (!inputDone) {
                    val inIndex = codec.dequeueInputBuffer(10_000)
                    if (inIndex >= 0) {
                        val buffer = codec.getInputBuffer(inIndex) ?: return null
                        buffer.clear()
                        val size = extractor.readSampleData(buffer, 0)
                        val pts = extractor.sampleTime
                        if (size < 0 || pts < 0 || pts >= stopUs) {
                            codec.queueInputBuffer(inIndex, 0, 0, maxOf(0, pts), MediaCodec.BUFFER_FLAG_END_OF_STREAM)
                            inputDone = true
                        } else {
                            codec.queueInputBuffer(inIndex, 0, size, pts, 0)
                            extractor.advance()
                        }
                    }
                }
                val outIndex = codec.dequeueOutputBuffer(info, 10_000)
                if (outIndex >= 0) {
                    val out = codec.getOutputBuffer(outIndex)
                    if (out != null && info.size > 0 && sampleCount < capacity) {
                        out.position(info.offset)
                        out.limit(info.offset + info.size)
                        val pcm = out.slice().order(ByteOrder.LITTLE_ENDIAN)
                        if (pcm.remaining() >= 2 * channels) {
                            val frameCount = (pcm.remaining() / (2 * channels)).coerceAtMost(capacity - sampleCount)
                            repeat(frameCount) {
                                var sum = 0
                                repeat(channels) { sum += pcm.short.toInt() }
                                samples[sampleCount++] = (sum / channels).coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt()).toShort()
                            }
                        }
                    }
                    outputDone = info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0
                    codec.releaseOutputBuffer(outIndex, false)
                }
            }

            val sourceRate = runCatching { codec.outputFormat.getInteger(MediaFormat.KEY_SAMPLE_RATE) }.getOrDefault(sampleRate)
            if (sampleCount == 0 || sourceRate <= 0) return null
            val outputCount = (sampleCount.toLong() * 16_000 / sourceRate).toInt().coerceIn(1, 24_000)
            val output = ByteArrayOutputStream(outputCount * 2)
            for (i in 0 until outputCount) {
                val position = i.toDouble() * sourceRate / 16_000.0
                val left = floor(position).toInt().coerceIn(0, sampleCount - 1)
                val right = (left + 1).coerceAtMost(sampleCount - 1)
                val fraction = position - left
                val value = (samples[left] * (1.0 - fraction) + samples[right] * fraction).toInt()
                    .coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt())
                output.write(value and 0xff)
                output.write((value shr 8) and 0xff)
            }
            output.toByteArray()
        } catch (_: Exception) {
            null
        } finally {
            runCatching { codec?.stop() }
            runCatching { codec?.release() }
            runCatching { extractor.release() }
        }
    }
}
