# m4self Android APK

Native Android Activity with bundled offline web assets (WebView); no network permission. External shopping links open in the system browser. JSON backup import and export use Android's document picker. The WebView and PWA have distinct local storage; use JSON export/import to transfer data. PIN remains an interface lock, not encryption.

Build with Android SDK (platform 35 recommended), JDK, Node.js, Python 3 and installed Android build tools: `bash android/build.sh`. Output: `android/out/m4self.apk`. GitHub Actions builds and verifies the APK. The first public test release uses a temporary signing key; subsequent differently signed builds require backing up data, uninstalling the old build, and reinstalling. Never publish or commit private signing keys. For stable updates configure a private release keystore outside this repository.
