# BT Audio Test RPK

A diagnostic QuickApp for Vela watches. It requests the OpenVela A2DP Source profile (profile index 1) for an already-paired headset address and plays a short original stereo WAV sample through system.audio.

## Test
1. Pair earbuds using the watch's normal Bluetooth settings first.
2. Enter the paired device address.
3. Tap REQUEST A2DP SOURCE and record the callback/status.
4. Tap PLAY TEST TONE and check whether the sound is heard in the earbuds or the watch speaker.
5. Capture the app screen and runtime logs.

REQUEST ACCEPTED means the API accepted the request; it does not prove the profile connected. BLE discovery is not used because BLE scanning is not classic Bluetooth A2DP. The app cannot force the system audio route; it uses the normal Vela audio service. Profile index 1 is A2DP Source in the OpenVela enum; firmware-specific exposure and permissions remain to be tested.