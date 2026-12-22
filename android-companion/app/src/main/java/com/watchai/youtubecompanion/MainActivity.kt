package com.watchai.youtubecompanion
import android.os.Bundle
import android.widget.*
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.launch

class MainActivity : AppCompatActivity() {
 private lateinit var status: TextView
 private lateinit var query: EditText
 private lateinit var results: LinearLayout
 private val parser by lazy { YouTubeParser() }
 override fun onCreate(savedInstanceState: Bundle?) {
  super.onCreate(savedInstanceState)
  val root=LinearLayout(this).apply { orientation=LinearLayout.VERTICAL; setPadding(24,32,24,24) }
  status=TextView(this).apply { text="WatchTube • Redmi Watch 4"; textSize=20f }
  query=EditText(this).apply { hint="Search YouTube"; singleLine=true }
  val search=Button(this).apply { text="Search"; setOnClickListener { runSearch() } }
  val connect=Button(this).apply { text="Diagnose Notify bridge"; setOnClickListener { status.text=NotifyWearableBridge(this@MainActivity).diagnose() } }
  results=LinearLayout(this).apply { orientation=LinearLayout.VERTICAL }
  root.addView(status); root.addView(query); root.addView(search); root.addView(connect); root.addView(results)
  setContentView(ScrollView(this).apply { addView(root) })
 }
 private fun runSearch() {
  val term=query.text?.toString()?.trim().orEmpty()
  if(term.isBlank()) return
  status.text="Searching…"
  lifecycleScope.launch {
   runCatching { parser.search(term) }.onSuccess { videos ->
    results.removeAllViews()
    videos.forEach { v ->
     results.addView(Button(this@MainActivity).apply {
      text=v.title+"\n"+v.author+" • "+v.duration
      setOnClickListener { status.text="Selected: "+v.title+" (stream resolver available through parser)" }
     })
    }
    status.text=videos.size.toString()+" results"
   }.onFailure { status.text="Search failed: "+(it.message ?: "unknown") }
  }
 }
}
