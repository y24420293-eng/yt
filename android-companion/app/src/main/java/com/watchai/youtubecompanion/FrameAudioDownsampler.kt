package com.watchai.youtubecompanion

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.media.MediaMetadataRetriever
import java.io.ByteArrayOutputStream
import kotlin.math.min

/** Fits a decoded frame into a 390x220 letterboxed JPEG, capped at 18 KiB. */
class FrameAudioDownsampler {
    fun frame(url: String, timeMs: Long, quality: Int = 48): ByteArray? {
        val retriever = MediaMetadataRetriever()
        var source: Bitmap? = null
        var target: Bitmap? = null
        return try {
            retriever.setDataSource(url, emptyMap())
            source = retriever.getFrameAtTime(timeMs.coerceAtLeast(0) * 1_000, MediaMetadataRetriever.OPTION_CLOSEST)
                ?: return null
            target = Bitmap.createBitmap(WIDTH, HEIGHT, Bitmap.Config.RGB_565)
            val canvas = Canvas(target)
            canvas.drawColor(Color.BLACK)
            val scale = min(WIDTH.toFloat() / source.width, HEIGHT.toFloat() / source.height)
            val drawWidth = source.width * scale
            val drawHeight = source.height * scale
            val left = (WIDTH - drawWidth) / 2f
            val top = (HEIGHT - drawHeight) / 2f
            val paint = Paint(Paint.FILTER_BITMAP_FLAG or Paint.DITHER_FLAG)
            canvas.drawBitmap(source, null, RectF(left, top, left + drawWidth, top + drawHeight), paint)

            var q = quality.coerceIn(20, 85)
            while (q >= MIN_QUALITY) {
                val output = ByteArrayOutputStream(18 * 1024)
                target.compress(Bitmap.CompressFormat.JPEG, q, output)
                val bytes = output.toByteArray()
                if (bytes.size <= MAX_BYTES) return bytes
                q -= QUALITY_STEP
            }
            null
        } catch (_: Exception) {
            null
        } finally {
            source?.recycle()
            target?.recycle()
            runCatching { retriever.release() }
        }
    }

    companion object {
        private const val WIDTH = 390
        private const val HEIGHT = 220
        private const val MAX_BYTES = 18 * 1024
        private const val MIN_QUALITY = 15
        private const val QUALITY_STEP = 8
    }
}
