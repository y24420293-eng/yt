package com.watchai.youtubecompanion
import android.app.*
import android.content.Context
import android.content.Intent
import android.media.MediaMetadata
import android.media.session.MediaSession
import android.media.session.PlaybackState
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat

class PlaybackBridgeService:Service() {
 private var session:MediaSession?=null
 override fun onCreate() {
  super.onCreate()
  session=MediaSession(this,"WatchTube").apply {
   setCallback(object:MediaSession.Callback(){ override fun onPlay(){state(PlaybackState.STATE_PLAYING)}; override fun onPause(){state(PlaybackState.STATE_PAUSED)} })
   isActive=true
  }
  if(Build.VERSION.SDK_INT>=26) getSystemService(NotificationManager::class.java).createNotificationChannel(NotificationChannel("watchtube","WatchTube",NotificationManager.IMPORTANCE_LOW))
 }
 override fun onStartCommand(intent:Intent?,flags:Int,startId:Int):Int {
  val title=intent?.getStringExtra("title") ?: "WatchTube"
  session?.setMetadata(MediaMetadata.Builder().putString(MediaMetadata.METADATA_KEY_TITLE,title).build())
  state(PlaybackState.STATE_PLAYING)
  startForeground(41,NotificationCompat.Builder(this,"watchtube").setSmallIcon(android.R.drawable.ic_media_play).setContentTitle("WatchTube").setContentText(title).setOngoing(true).build())
  return START_STICKY
 }
 private fun state(s:Int){session?.setPlaybackState(PlaybackState.Builder().setActions(PlaybackState.ACTION_PLAY or PlaybackState.ACTION_PAUSE or PlaybackState.ACTION_PLAY_PAUSE).setState(s,PlaybackState.PLAYBACK_POSITION_UNKNOWN,1f).build())}
 override fun onDestroy(){session?.isActive=false;session?.release();session=null;super.onDestroy()}
 override fun onBind(intent:Intent?):IBinder?=null
 companion object { fun start(c:Context,title:String){val i=Intent(c,PlaybackBridgeService::class.java).putExtra("title",title);if(Build.VERSION.SDK_INT>=26)c.startForegroundService(i) else c.startService(i)} }
}
