package com.watchai.youtubecompanion
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Rect
import android.media.MediaMetadataRetriever
import java.io.ByteArrayOutputStream

/** Produces bounded 390x220 RGB565-scaled JPEG frames for the watch's low-memory UI. */
class FrameAudioDownsampler {
 fun frame(url:String,timeMs:Long,quality:Int=42):ByteArray? {
  val r=MediaMetadataRetriever()
  return try {
   r.setDataSource(url, emptyMap())
   val src=r.getFrameAtTime(timeMs*1000,MediaMetadataRetriever.OPTION_CLOSEST_SYNC) ?: return null
   val dst=Bitmap.createBitmap(390,220,Bitmap.Config.RGB_565)
   Canvas(dst).drawBitmap(src,null,Rect(0,0,390,220),Paint(Paint.FILTER_BITMAP_FLAG)); src.recycle()
   val out=ByteArrayOutputStream(); dst.compress(Bitmap.CompressFormat.JPEG,quality.coerceIn(25,60),out); dst.recycle()
   out.toByteArray().takeIf{it.size<=18*1024}
  } catch(_:Exception){null} finally { r.release() }
 }
}
