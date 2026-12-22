package com.watchai.youtubecompanion
import android.content.Context
import java.lang.reflect.Proxy

/**
 * Notify/XMS runtime adapter. Add the licensed xms-wearable-lib_1.4_release.aar to app/libs.
 * Reflection keeps the project buildable without redistributing that binary.
 * Validate these symbols and callback signatures against the exact AAR before device use.
 */
class NotifyWearableBridge(private val context:Context) {
 fun diagnose():String = runCatching {
  val api=Class.forName("com.xiaomi.xms.wearable.Wearable")
  val getter=api.methods.firstOrNull { it.name=="getMessageApi" && it.parameterTypes.size==1 }
   ?: return "AAR loaded, but getMessageApi(Context) was not found"
  val client=getter.invoke(null,context) ?: return "MessageApi returned null"
  if(client.javaClass.methods.any{it.name=="sendMessage"}) "XMS MessageApi detected" else "MessageApi sendMessage missing"
 }.getOrElse { "Notify AAR unavailable: "+(it.message ?: it.javaClass.simpleName) }

 fun listen(onPacket:(ByteArray)->Unit):Boolean = runCatching {
  val api=Class.forName("com.xiaomi.xms.wearable.Wearable")
  val client=api.methods.first{it.name=="getMessageApi" && it.parameterTypes.size==1}.invoke(null,context) ?: return false
  val add=client.javaClass.methods.firstOrNull{it.name=="addListener" && it.parameterTypes.size==1} ?: return false
  val listenerType=add.parameterTypes[0]
  val listener=Proxy.newProxyInstance(listenerType.classLoader,arrayOf(listenerType)) { _, method, args ->
   if(method.name.contains("message",ignoreCase=true)) {
    val event=args?.firstOrNull()
    val getter=event?.javaClass?.methods?.firstOrNull{it.name=="getData" && it.parameterTypes.isEmpty()}
    val bytes=runCatching{getter?.invoke(event) as? ByteArray}.getOrNull()
    if(bytes!=null) onPacket(bytes)
   }
   null
  }
  add.invoke(client,listener)
  true
 }.getOrDefault(false)

 fun send(target:String,bytes:ByteArray):Boolean = runCatching {
  val api=Class.forName("com.xiaomi.xms.wearable.Wearable")
  val client=api.methods.first{it.name=="getMessageApi" && it.parameterTypes.size==1}.invoke(null,context) ?: return false
  val method=client.javaClass.methods.firstOrNull{it.name=="sendMessage" && it.parameterTypes.size>=2} ?: return false
  val args=arrayOfNulls<Any>(method.parameterTypes.size); args[0]=target; args[1]=bytes
  method.invoke(client,*args); true
 }.getOrDefault(false)
}
