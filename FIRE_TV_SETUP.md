# Badgergander On Tap — Amazon Fire TV Stick Setup

This repository includes a **Capacitor Android / Fire TV** wrapper (`android/`) pre-configured for a 17.3" 16:9 landscape wall display:

- **Fire TV Home Screen Support** (`LEANBACK_LAUNCHER` + `tv_banner`)
- **Always-On Display** (`FLAG_KEEP_SCREEN_ON` + `android:keepScreenOn` prevents the screen from sleeping while open)
- **Auto-Launch on Boot** (`BOOT_COMPLETED` receiver reopens the taplist after Fire Stick reboots or power blinks)
- **True Immersive Full-Screen** (hides system/status bars automatically)
- **Landscape Locked** (`sensorLandscape`)
- **D-Pad Focus Highlighting** for Fire TV remote navigation

---

## Option A: Download Prebuilt APK from GitHub Actions (No Android Studio Needed)

1. Sync/push this repo to GitHub.
2. Open your repo on GitHub → **Actions** → **Build Fire TV APK** → latest green run.
3. Under **Artifacts**, download **`badgergander-firetv-apk`** and unzip `badgergander-firetv.apk`.

## Option B: Build Locally with Android Studio / CLI

Requires **Node.js 22+**, **JDK 21**, and **Android Studio** (Android SDK 36):

```bash
npm install --legacy-peer-deps
npm run cap:sync
# Open in Android Studio:
npm run cap:open
# Or build the debug APK directly from terminal:
npm run android:debug
```

The APK will be generated at `android/app/build/outputs/apk/debug/app-debug.apk`.

---

## Sideloading onto Your Fire TV Stick

### 1. Enable Developer Options on Fire Stick
1. On Fire TV, go to **Settings → My Fire TV → About**.
2. Click your Fire TV Stick name **7 times** until it says *"You are already a developer."*
3. Go back to **Settings → My Fire TV → Developer Options**:
   - Turn **ADB Debugging** → **ON**
   - Turn **Install Unknown Apps** → **ON** (if using Downloader)
4. Note your Fire Stick's IP address under **Settings → My Fire TV → About → Network**.

### 2. Install via ADB over Wi-Fi (Fastest)
From a computer on the same Wi-Fi network (with Android Platform Tools / `adb` installed):

```bash
adb connect <FIRE_STICK_IP>:5555
# Accept the "Allow USB Debugging" prompt on the TV screen, then:
adb install -r badgergander-firetv.apk
```

You'll now see **Badgergander On Tap** in your Fire TV **Your Apps & Channels** list.

### 3. Enter Brewfather Credentials Easily (Without Remote Typing)
- Install the official **Amazon Fire TV** app on your phone — it gives you a full phone keyboard that types straight into the **Settings → Brewfather User ID / API Key** fields on the TV.
- Or export your config JSON from your desktop browser (**Settings → Export / Sync**) and paste it via the Fire TV phone app.

---

## Keeping Fire TV Awake 24/7 (Including Smart-Plug Display Setups)

If the Fire Stick stays powered on permanently while the display is switched on/off via a smart outlet, Fire OS has built-in inactivity timers that will still kick the app back to the Home screen and put the stick to sleep unless disabled on the device.

### 1. On-Device Fire TV Settings (with the remote)
1. **Disable "Still Watching?"** *(prevents the 4-hour prompt that returns to Home)*:
   - **Settings → Preferences → Data Usage Monitoring → Still Watching → OFF**
2. **Disable Screensaver & Ambient Experience**:
   - **Settings → Display & Sounds → Screensaver → Start Time → Never**
   - If present, turn **Settings → Display & Sounds → Ambient Experience** → **OFF**
   - On Fire TV Stick 4K Max / Fire OS 8, also check the nested timeout:
     **Settings → Display & Sounds → Ambient Experience → Ambient Preferences → Advanced Settings → Ambient Experience Timeout → Never**
3. **Disable HDMI-CEC Device Control** *(prevents display power events from sleeping the Fire Stick)*:
   - **Settings → Display & Sounds → HDMI-CEC Device Control → OFF**

### 2. One-Time ADB Configuration
Connect via ADB over Wi-Fi and run these commands once (they persist across reboots, though major Fire OS updates can occasionally reset them):

```bash
adb connect <FIRE_STICK_IP>:5555

# Disable Fire OS's hidden 20-minute sleep timer (-1 works reliably on Fire OS 8)
adb shell settings put secure sleep_timeout -1

# Set screensaver timeout to ~24 days (how Fire OS encodes "Never" — do not use 0)
adb shell settings put system screen_off_timeout 2147460000

# Stay awake permanently while powered on (sets PowerManagerService stay-on to all power sources)
adb shell svc power stayon true

# Required on Fire OS 8 (Android 11+) so BootReceiver can auto-launch on reboot
adb shell appops set com.badgergander.ontap SYSTEM_ALERT_WINDOW allow

# Verify the settings took
adb shell settings get secure sleep_timeout
adb shell settings get system screen_off_timeout
adb shell settings get global stay_on_while_plugged_in

# Reboot once to apply PowerManager changes cleanly (and test boot auto-launch)
adb reboot
```

### 3. Smart-Plug Display Handshake Tips
If the monitor ever wakes up to "No Signal" or a black screen after the smart outlet cuts and restores AC power:
- **Hardware fix:** Place an inline **1080p HDMI pass-through EDID emulator / keeper** (male-to-female pass-through, not a headless dummy plug) between the Fire Stick and the monitor so the stick always sees an active display.
- **Smart-home automation (e.g., Home Assistant):** Send a wake + launch command right after switching the smart outlet on:
  ```bash
  adb shell input keyevent KEYCODE_WAKEUP
  adb shell am start -n com.badgergander.ontap/.MainActivity
  ```

---

## Live Auto-Updates from GitHub Pages

The APK is configured via `server.url` in `capacitor.config.ts` to load `https://ewills195.github.io/Badgergander-On-Tap-Display/` directly. After sideloading the APK once, future web UI updates deployed to GitHub Pages will appear automatically on reload/relaunch without rebuilding or reinstalling the APK.

> **Note:** Native Android wrapper updates (such as boot auto-launch or manifest/window flag changes) require downloading and re-sideloading the updated `badgergander-firetv.apk` once via `adb install -r badgergander-firetv.apk`.
