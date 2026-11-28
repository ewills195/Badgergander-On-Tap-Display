# Badgergander On Tap — Amazon Fire TV Stick Setup

This repository includes a **Capacitor Android / Fire TV** wrapper (`android/`) pre-configured for a 17.3" 16:9 landscape wall display:

- **Fire TV Home Screen Support** (`LEANBACK_LAUNCHER` + `tv_banner`)
- **Always-On Display** (`FLAG_KEEP_SCREEN_ON` prevents the screen from sleeping while open)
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

## Live Auto-Updates from GitHub Pages

The APK is configured via `server.url` in `capacitor.config.ts` to load `https://ewills195.github.io/Badgergander-On-Tap-Display/` directly. After sideloading the APK once, future UI and code updates deployed to GitHub Pages will appear automatically on reload/relaunch without rebuilding or reinstalling the APK.
