package com.watchai.youtubecompanion
import android.content.Context

/**
 * Notify/XMS runtime adapter. Add the licensed xms-wearable-lib_1.4_release.aar to app/libs.
 * Reflection deliberately keeps the project buildable without redistributing that binary.
 * Exact 1.4 API signatures still need validation against the installed AAR.
 */
class NotifyWearableBridge(private val context:Context) {
 fun diagnose():String = runCatching {
  val api=Class.forName("com.xiaomi.xms.wearable.Wearable")
  val getter=api.methods.firstOrNull { it.name=="getMessageApi" && it.parameterTypes.size==1 }
   ?: return "AAR loaded, but getMessageApi(Context) was not found"
  val client=getter.invoke(null,context) ?: return "MessageApi returned null"
  if(client.javaClass.methods.any{it.name=="sendMessage"}) "XMS MessageApi detected" else "MessageApi sendMessage missing"
 }.getOrElse { "Notify AAR unavailable: "+(it.message ?: it.javaClass.simpleName) }
 fun send(target:String,bytes:ByteArray):Boolean = runCatching {
  val api=Class.forName("com.xiaomi.xms.wearable.Wearable")
  val client=api.methods.first{it.name=="getMessageApi" && it.parameterTypes.size==1}.invoke(null,context) ?: return false
  val method=client.javaClass.methods.firstOrNull{it.name=="sendMessage" && it.parameterTypes.size>=2} ?: return false
  val args=arrayOfNulls<Any>(method.parameterTypes.size); args[0]=target; args[1]=bytes
  method.invoke(client,*args); true
 }.getOrDefault(false)
}
