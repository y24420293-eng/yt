package com.watchai.youtubecompanion
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.TimeUnit

data class VideoItem(val videoId:String,val title:String,val author:String,val duration:String,val thumbnail:String)
data class StreamInfo(val videoId:String,val title:String,val videoUrl:String?,val audioUrl:String?)
data class CommentItem(val author:String,val text:String,val likes:String)

class YouTubeParser {
 private val http=OkHttpClient.Builder().callTimeout(25,TimeUnit.SECONDS).build()
 private val type="application/json; charset=utf-8".toMediaType()
 private val context=JSONObject("""{"client":{"clientName":"WEB","clientVersion":"2.20251201.01.00","hl":"en","gl":"US"}}""")
 private fun post(endpoint:String,payload:JSONObject):JSONObject {
  val req=Request.Builder().url("https://www.youtube.com/youtubei/v1/"+endpoint+"?prettyPrint=false")
   .post(payload.toString().toRequestBody(type)).header("User-Agent","Mozilla/5.0").build()
  http.newCall(req).execute().use { check(it.isSuccessful) { "YouTube HTTP "+it.code }; return JSONObject(it.body?.string().orEmpty()) }
 }
 suspend fun search(term:String):List<VideoItem> = withContext(Dispatchers.IO) {
  val root=post("search",JSONObject().put("context",context).put("query",term)); val out=mutableListOf<VideoItem>()
  walk(root) { n -> val v=n.optJSONObject("videoRenderer") ?: return@walk
   val id=v.optString("videoId"); if(id.isNotBlank()) out.add(VideoItem(id,text(v.optJSONObject("title")),text(v.optJSONObject("ownerText")),text(v.optJSONObject("lengthText")),v.optJSONArray("thumbnail")?.optJSONObject(0)?.optString("url").orEmpty()))
  }
  out.distinctBy { it.videoId }.take(20)
 }
 suspend fun resolve(videoId:String):StreamInfo = withContext(Dispatchers.IO) {
  val root=post("player",JSONObject().put("context",context).put("videoId",videoId))
  val detail=root.optJSONObject("videoDetails") ?: JSONObject()
  val formats=root.optJSONObject("streamingData")?.optJSONArray("adaptiveFormats") ?: error("No stream data")
  var video:String?=null; var audio:String?=null
  for(i in 0 until formats.length()) { val f=formats.optJSONObject(i) ?: continue; val url=f.optString("url").takeIf { it.isNotBlank() }
   if(url!=null && f.optString("mimeType").startsWith("video/") && video==null) video=url
   if(url!=null && f.optString("mimeType").startsWith("audio/") && audio==null) audio=url
  }
  check(video!=null || audio!=null) { "Cipher-only formats: signature deciphering is not included" }
  StreamInfo(videoId,detail.optString("title","YouTube video"),video,audio)
 }
 suspend fun comments(videoId:String):List<CommentItem> = withContext(Dispatchers.IO) {
  val req=Request.Builder().url("https://www.youtube.com/watch?v="+videoId).build()
  val html=http.newCall(req).execute().use { check(it.isSuccessful); it.body?.string().orEmpty() }
  val marker="ytInitialData = "; val at=html.indexOf(marker); if(at<0) return@withContext emptyList()
  val start=html.indexOf('{',at); val end=html.indexOf("</script>",start)
  if(start<0 || end<0) return@withContext emptyList()
  val root=runCatching { JSONObject(html.substring(start,end).trim().removeSuffix(";")) }.getOrNull() ?: return@withContext emptyList()
  val out=mutableListOf<CommentItem>()
  walk(root) { n -> val c=n.optJSONObject("commentRenderer") ?: return@walk
   out.add(CommentItem(text(c.optJSONObject("authorText")),text(c.optJSONObject("contentText")),text(c.optJSONObject("voteCount"))))
  }; out.take(50)
 }
 private fun walk(v:Any?,visit:(JSONObject)->Unit) { when(v) {
  is JSONObject -> { visit(v); val it=v.keys(); while(it.hasNext()) walk(v.opt(it.next()),visit) }
  is JSONArray -> for(i in 0 until v.length()) walk(v.opt(i),visit)
 } }
 private fun text(o:JSONObject?):String { if(o==null)return ""; o.optString("simpleText").takeIf{it.isNotBlank()}?.let{return it}
  val runs=o.optJSONArray("runs") ?: return ""; return (0 until runs.length()).joinToString(""){runs.optJSONObject(it)?.optString("text").orEmpty()}
 }
}
