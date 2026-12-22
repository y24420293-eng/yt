package com.watchai.youtubecompanion

import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.widget.*
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class MainActivity : AppCompatActivity() {
    private lateinit var status: TextView
    private lateinit var query: EditText
    private lateinit var results: LinearLayout
    private val parser by lazy { YouTubeParser() }
    private val notifyBridge by lazy { NotifyWearableBridge() }
    private val frameDownsampler by lazy { FrameAudioDownsampler() }
    private val audioDownsampler by lazy { AudioPcmDownsampler() }
    private val packetizer by lazy { WatchPacketizer(notifyBridge, WATCH_PACKAGE) }
    private var playbackJob: Job? = null
    private var pendingVideo: VideoItem? = null

    private val notificationPermission = registerForActivityResult(ActivityResultContracts.RequestPermission()) {
        pendingVideo?.let { startPlayback(it) }
        pendingVideo = null
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(24, 32, 24, 24) }
        status = TextView(this).apply { text = "WatchTube • Redmi Watch 4"; textSize = 20f }
        query = EditText(this).apply { hint = "Search YouTube"; singleLine = true }
        val search = Button(this).apply { text = "Search"; setOnClickListener { runSearch() } }
        val connect = Button(this).apply { text = "Diagnose Notify bridge"; setOnClickListener { status.text = notifyBridge.diagnose() } }
        results = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        root.addView(status); root.addView(query); root.addView(search); root.addView(connect); root.addView(results)
        setContentView(ScrollView(this).apply { addView(root) })
    }

    private fun runSearch() {
        val term = query.text?.toString()?.trim().orEmpty()
        if (term.isBlank()) return
        status.text = "Searching…"
        lifecycleScope.launch {
            runCatching { parser.search(term) }.onSuccess { videos ->
                results.removeAllViews()
                videos.forEach { video ->
                    results.addView(Button(this@MainActivity).apply {
                        text = video.title + "\n" + video.author + " • " + video.duration
                        setOnClickListener { requestPlayback(video) }
                    })
                }
                status.text = "\${videos.size} results"
            }.onFailure { status.text = "Search failed: \${it.message ?: "unknown"}" }
        }
    }

    private fun requestPlayback(video: VideoItem) {
        if (Build.VERSION.SDK_INT >= 33 && ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            pendingVideo = video
            notificationPermission.launch(Manifest.permission.POST_NOTIFICATIONS)
        } else startPlayback(video)
    }

    private fun startPlayback(video: VideoItem) {
        playbackJob?.cancel()
        PlaybackBridgeService.start(this, video.title)
        status.text = "Resolving stream: \${video.title}"
        playbackJob = lifecycleScope.launch {
            val stream = runCatching { parser.resolve(video.videoId) }.getOrElse {
                status.text = "Stream resolve failed: \${it.message ?: "unknown"}"
                return@launch
            }
            if (stream.videoUrl == null && stream.audioUrl == null) {
                status.text = "No direct media URLs were returned"
                return@launch
            }
            status.text = "Extracting stream • \${notifyBridge.diagnose()}"
            var timeMs = 0L
            while (isActive && timeMs < MAX_STREAM_MS) {
                val frame = stream.videoUrl?.let { url -> withContext(Dispatchers.IO) { frameDownsampler.frame(url, timeMs) } }
                val audio = stream.audioUrl?.let { url -> withContext(Dispatchers.IO) { audioDownsampler.decode(url, timeMs, AUDIO_WINDOW_MS) } }
                if (frame == null && audio == null) {
                    status.text = "No decodable media at \${timeMs}ms; stopping"
                    break
                }
                var sent = false
                if (frame != null) sent = packetizer.send(WatchPacketizer.Type.FRAME_CHUNK, frame) || sent
                if (audio != null) sent = packetizer.send(WatchPacketizer.Type.AUDIO_CHUNK, audio) || sent
                if (!sent) {
                    status.text = "Media extracted, but Notify transport is not connected"
                    break
                }
                timeMs += AUDIO_WINDOW_MS
                status.text = "Streaming • \${timeMs / 1000}s"
                delay(40)
            }
            if (isActive) status.text = "Stream loop ended"
        }
    }

    override fun onDestroy() {
        playbackJob?.cancel()
        super.onDestroy()
    }

    companion object {
        private const val WATCH_PACKAGE = "com.yt.watch"
        private const val AUDIO_WINDOW_MS = 1_500L
        private const val MAX_STREAM_MS = 10 * 60 * 1_000L
    }
}