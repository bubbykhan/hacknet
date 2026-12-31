# Build HACKNET as a Native Android App (APK)

This web/PWA project is pre-configured with `capacitor.config.json`, matching `android-setup/AndroidManifest.permissions.xml`, and `android-setup/HacknetBridge.kt` so you can compile a real native Android APK with full OS Wi-Fi permissions (`NEARBY_WIFI_DEVICES`, `ACCESS_WIFI_STATE`, `ACCESS_FINE_LOCATION`, and `POST_NOTIFICATIONS`).

## 1. Export & Clone
1. Push/export this project to GitHub using the **GitHub** button in AI Studio.
2. Clone your repo locally:
   ```bash
   git clone <your-repo-url>
   cd <your-repo-folder>
   ```

## 2. Build the Web Bundle & Add Capacitor Android
```bash
npm install
npm install @capacitor/core @capacitor/android
npm install -D @capacitor/cli
npm run build
npx cap add android
```

## 3. Add Native Permissions & Wi-Fi Bridge
1. Copy the `<uses-permission>` lines from `android-setup/AndroidManifest.permissions.xml` into:
   `android/app/src/main/AndroidManifest.xml` (inside `<manifest>`).
2. Copy `android-setup/HacknetBridge.kt` into:
   `android/app/src/main/java/com/zubairkhan/hacknet/HacknetBridge.kt`
3. In `MainActivity.java` / `MainActivity.kt` (extending Capacitor's `BridgeActivity`), register the bridge:
   ```kotlin
   private lateinit var hacknetBridge: HacknetBridge

   override fun onCreate(savedInstanceState: Bundle?) {
       super.onCreate(savedInstanceState)
       hacknetBridge = HacknetBridge(this, bridge.webView)
       bridge.webView.addJavascriptInterface(hacknetBridge, "HacknetAndroidNative")
       hacknetBridge.injectJsShim()
   }

   override fun onRequestPermissionsResult(
       requestCode: Int,
       permissions: Array<out String>,
       grantResults: IntArray
   ) {
       super.onRequestPermissionsResult(requestCode, permissions, grantResults)
       if (requestCode == HacknetBridge.REQ_CODE_WIFI_PERMS) {
           hacknetBridge.notifyPermissionResult()
       }
   }
   ```

## 4. Connect Qwen2.5 (Ollama / vLLM / LM Studio) from Android
- Run Ollama on your PC/server reachable on the same Wi-Fi LAN:
  ```bash
  OLLAMA_HOST=0.0.0.0:11434 OLLAMA_ORIGINS="*" ollama serve
  ollama pull qwen2.5-coder:7b
  ```
- In the app's **AI Engine**, set the endpoint to your computer's LAN IP (e.g. `http://192.168.1.50:11434`) and tap **Check**.
- For remote access over HTTPS, use a tunnel (Cloudflare Tunnel / Tailscale / reverse proxy) instead of exposing port `11434` directly to the internet.

## 5. Sync & Build APK in Android Studio
```bash
npm run build
npx cap sync android
npx cap open android
```
Then inside Android Studio: **Build -> Build Bundle(s) / APK(s) -> Build APK(s)**.
