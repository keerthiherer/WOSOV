# WOSOV — Whisper One Shop One Voice

**Your whole shop. One voice.**

WOSOV is a voice-first, mobile-friendly operating assistant concept for Indian Kirana stores. It helps a shop owner handle billing, stock checks, damage/expiry awareness, suppliers, and simple order notes using voice + guided confirmation cards. This repo contains:

- A **web app** (HTML/CSS/JS) you can run locally in a browser.
- A **native Android app** (WebView) that loads the same UI from `assets` and adds:
  - Android **TextToSpeech** for spoken replies (phone speaker).
  - Android **speech recognition** (`RecognizerIntent`) as a fallback input path.
  - Hooks to open **Wispr Flow** (`com.wispr.flowapp`) for better Indian-accent dictation (use Wispr keyboard/Bubble in the app’s dictation box).

> Demo/PoC only: UPI/payment is **simulated** (no real PSP integration). Data is stored in **localStorage** (web) inside the app WebView (Android).

## Features (current)

- **One-page UI** with tabs: **Voice**, **Stock**, **Orders & Suppliers**, **Sales & Shrinkage**
- Dashboard metrics (sales today, cash/UPI totals, low stock count, shrinkage total, order counts)
- **Voice flows (guided)**:
  - Billing: e.g. “Bill two Tata Salt and half kilo Toor Dal, UPI/cash” → draft card → **confirm** → updates stock + logs sale (demo)
  - Damage: “Mark three Amul Milk packets damaged today” → draft → confirm (optional supplier claim flag) → shrinkage log
  - Alerts/read warnings, basic navigation commands (“show stock”, etc.)
  - **Wispr Flow dictation box**: tap field → dictate with Wispr keyboard/Bubble → **Use text** → same command parsing + confirm cards
- **Languages (UI selector)**: includes English (India), Hindi, Tamil, Telugu, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Urdu, Odia, Assamese (TTS/STT quality depends on device engines)
- **Preloaded demo data**: 10 stock items + 3 suppliers (reset logic clears bad cache on first load after certain updates)
- **Undo toast** for recent actions (demo)

## Project structure

```
.
├── index.html          # Web UI
├── styles.css
├── app.js              # App logic (shared)
├── android/            # Android Studio/Gradle project (WebView app)
│   └── app/src/main/
│       ├── assets/     # Copy of index.html/css/app.js loaded by WebView
│       ├── java/.../MainActivity.java
│       └── ...
└── releases/
    └── WOSOV-debug.apk # Prebuilt debug APK (if committed)
```

## Run the web app (quick)

From the repo root (PowerShell on Windows):

```powershell
python -m http.server 4173
```

Open `http://localhost:4173` in a browser. For best mic behavior use **Chrome** and allow microphone permission.

## Build & install the Android app

### Requirements

- Android SDK (platform-tools, build-tools, platforms as configured in `android/app/build.gradle`)
- JDK 17 (project uses Java 17 in Gradle config)
- ADB + a connected Android device (USB debugging) or emulator

### Build (debug)

From repo root:

```powershell
cd android
$env:JAVA_HOME="C:\Path\To\JDK17"
$env:ANDROID_SDK_ROOT="C:\Users\<you>\AppData\Local\Android\Sdk"
$env:GRADLE_USER_HOME="C:\Users\<you>\.gradle"
.\gradlew.bat :app:assembleDebug
```

APK output (typical):

`android/app/build/outputs/apk/debug/app-debug.apk`

### Install to a connected device

```powershell
$env:ANDROID_SDK_ROOT="C:\Users\<you>\AppData\Local\Android\Sdk"
& "$env:ANDROID_SDK_ROOT\platform-tools\adb.exe" install -r android\app\build\outputs\apk\debug\app-debug.apk
& "$env:ANDROID_SDK_ROOT\platform-tools\adb.exe" shell am start -n com.wosov.app/.MainActivity
```

If you use the committed prebuilt APK:

```powershell
adb install -r releases/WOSOV-debug.apk
```

## Wispr Flow (recommended for Indian accents)

1. Install **Wispr Flow** from Google Play (package commonly `com.wispr.flowapp`).
2. Enable its keyboard/Bubble/permissions as prompted by Wispr.
3. In **WOSOV (Android app)**: go to **Voice** tab, tap the dictation box, use **Wispr** to dictate, then tap **Use text**. Confirm actions on the card.

The in-app button labeled **“Use Wispr (tap box)”** focuses the dictation field so Wispr can be used there. Opening the separate Wispr app is optional.

## Notes & limitations

- **Not a real payment system**: UPI/cash flows are demos only.
- **STT/TTS quality** depends on the device and installed engines/languages.
- **WebView + Android**: some browser-only speech APIs behave differently; native bridges are used where implemented.
- Data is local (demo). Clearing app data resets to default demo stock/suppliers.

## Tech stack

- **Web**: HTML5, CSS3, vanilla JavaScript
- **Android**: Kotlin/Java Android app wrapping the web UI in a `WebView` (see `android/`)

## License

Add a license file if you plan to distribute publicly (not specified in this repo yet).

## Contributing

This is a hackathon/demo project. Issues and PRs are welcome — please describe device model, Android version, and steps to reproduce for bugs.
