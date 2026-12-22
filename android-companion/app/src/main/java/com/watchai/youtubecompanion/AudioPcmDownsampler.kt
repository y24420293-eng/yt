package com.watchai.youtubecompanion

import android.media.MediaCodec
import android.media.MediaExtractor
import android.media.MediaFormat
import java.io.ByteArrayOutputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.floor

/** Decodes a short remote audio segment and resamples it to mono 16 kHz signed PCM16. */
class AudioPcmDownsampler {
    fun decode(url: String, startMs: Long = 0, durationMs: Long = 1500): ByteArray? {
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
            extractor.seekTo(startMs * 1000, MediaExtractor.SEEK_TO_CLOSEST_SYNC)
            val samples = ArrayList<Short>((sampleRate * durationMs / 1000).toInt())
            val info = MediaCodec.BufferInfo()
            var inputDone = false
            var outputDone = false
            val stopUs = (startMs + durationMs) * 1000
            while (!outputDone && samples.size < sampleRate * durationMs / 1000 + sampleRate) {
                if (!inputDone) {
                    val inIndex = codec.dequeueInputBuffer(10_000)
                    if (inIndex >= 0) {
                        val buffer = codec.getInputBuffer(inIndex) ?: return null
                        val size = extractor.readSampleData(buffer, 0)
                        val pts = extractor.sampleTime
                        if (size < 0 || pts >= stopUs) {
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
                    if (out != null && info.size > 0) {
                        out.position(info.offset)
                        out.limit(info.offset + info.size)
                        val pcm = out.slice().order(ByteOrder.LITTLE_ENDIAN)
                        val frameCount = pcm.remaining() / (2 * channels)
                        repeat(frameCount) {
                            var sum = 0
                            repeat(channels) { sum += pcm.short.toInt() }
                            samples.add((sum / channels).coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt()).toShort())
                        }
                    }
                    outputDone = info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0
                    codec.releaseOutputBuffer(outIndex, false)
                }
            }
            val sourceRate = runCatching { codec.outputFormat.getInteger(MediaFormat.KEY_SAMPLE_RATE) }.getOrDefault(sampleRate)
            if (samples.isEmpty() || sourceRate <= 0) return null
            val outputCount = (samples.size.toLong() * 16_000 / sourceRate).toInt().coerceAtMost(24_000)
            val out = ByteArrayOutputStream(outputCount * 2)
            for (i in 0 until outputCount) {
                val pos = i.toDouble() * sourceRate / 16_000.0
                val left = floor(pos).toInt().coerceIn(0, samples.lastIndex)
                val right = (left + 1).coerceAtMost(samples.lastIndex)
                val fraction = pos - left
                val value = (samples[left] * (1.0 - fraction) + samples[right] * fraction).toInt()
                    .coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt())
                out.write(value and 0xff)
                out.write((value shr 8) and 0xff)
            }
            out.toByteArray()
        } catch (_: Exception) {
            null
        } finally {
            runCatching { codec?.stop() }
            runCatching { codec?.release() }
            extractor.release()
        }
    }
}
