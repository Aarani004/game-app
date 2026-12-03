# Building Prism Rift AR for Android (.apk & .aab)

This project includes a configured Capacitor Android project under `android/` (`com.prismrift.ar`) with `CAMERA` permissions and custom launcher icons.

Because compiling `.apk` / `.aab` binaries requires JDK 21 and the Android SDK (not installed in the browser preview sandbox), use either option below:

---

## 1. Local Build (with Android Studio or Android SDK + JDK 21)

- **Build a sideloadable `.apk`:**
  ```bash
  npm run android:apk
  ```
  Output: `android/app/build/outputs/apk/debug/app-debug.apk`

- **Build a Play Store `.aab`:**
  ```bash
  npm run android:open
  ```
  Then in Android Studio: **Build > Generate Signed Bundle / APK > Android App Bundle (.aab)** (or run `npm run android:aab` once keystore signing is configured in `android/app/build.gradle`).

---

## 2. Cloud APK Build via GitHub Actions (No Local Android Studio Needed)

A workflow is included at `.github/workflows/build-apk.yml`:
1. Push this project to a GitHub repository.
2. Open the **Actions** tab and run **Build Android APK**.
3. Download **`prism-rift-ar-debug-apk`** from the workflow run artifacts and install `app-debug.apk` on any Android device.
