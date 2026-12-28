export default {
 data:{deviceId:'',btStatus:'NOT TESTED',audioStatus:'READY',detail:'Pair earbuds in system settings, then enter their Bluetooth address.',log:'Waiting for test.'},
 onDeviceIdChange:function(e){this.deviceId=e&&e.value?String(e.value).trim():''},
 connectA2dpSource:function(){
  var id=String(this.deviceId||'').trim();
  if(!id){this.btStatus='MISSING DEVICE ID';this.detail='Enter the address of an already-paired audio device.';return;}
  try{
   var bt=require('@system.bluetooth.bt');
   this.btStatus='REQUESTING';this.detail='Calling connectProfiles with A2DP_SOURCE (profile 1).';
   console.log('[BTTEST] A2DP_SOURCE request for '+id);
   bt.connectProfiles({deviceId:id,profiles:[1],
    success:function(){this.btStatus='REQUEST ACCEPTED';this.detail='API accepted the request. This is not proof of an active A2DP connection.';this.log='connectProfiles success callback';console.log('[BTTEST] connectProfiles success callback');}.bind(this),
    fail:function(err,code){this.btStatus='REQUEST FAILED';this.detail='Bluetooth API rejected the request. Check the log for the error.';this.log='fail='+String(err)+' code='+String(code);console.log('[BTTEST] connectProfiles fail '+this.log);}.bind(this),
    complete:function(){console.log('[BTTEST] connectProfiles complete');}
   });
  }catch(err){this.btStatus='API UNAVAILABLE';this.detail=String(err);this.log='Bluetooth module load/call exception';console.log('[BTTEST] Bluetooth exception: '+String(err));}
 },
 playSample:function(){
  try{
   var audio=require('@system.audio');audio.src='/common/bt-test.wav';audio.volume=0.45;
   this.audioStatus='PLAY REQUESTED';this.log='Playing built-in 1.2-second stereo test tone.';console.log('[BTTEST] audio.play sample');audio.play();
   audio.getPlayState({success:function(s){this.audioStatus='STATE: '+String(s.state||'unknown').toUpperCase();this.log='Audio state='+String(s.state)+', src='+String(s.src);console.log('[BTTEST] audio state '+JSON.stringify(s));}.bind(this),
    fail:function(err,code){this.audioStatus='STATE CHECK FAILED';this.log='getPlayState fail='+String(err)+' code='+String(code);console.log('[BTTEST] audio state failure '+this.log);}.bind(this)});
  }catch(err){this.audioStatus='AUDIO API ERROR';this.log=String(err);console.log('[BTTEST] audio exception: '+String(err));}
 },
 stopSample:function(){try{var audio=require('@system.audio');audio.stop();this.audioStatus='STOP REQUESTED';this.log='audio.stop() called';}catch(err){this.audioStatus='STOP ERROR';this.log=String(err);}}
}