#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
test -n "$SDK"
PLATFORM="$SDK/platforms/android-35/android.jar"
if [[ ! -f "$PLATFORM" ]]; then
  PLATFORM="$(find "$SDK/platforms" -name android.jar | sort -V | tail -1)"
fi
test -f "$PLATFORM"
TOOLS="$(find "$SDK/build-tools" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -1)"
test -x "$TOOLS/aapt2"
BUILD="$PWD/android/out"
rm -rf "$BUILD"; mkdir -p "$BUILD/assets" "$BUILD/classes" "$BUILD/dex" "$BUILD/gen"
cp index.html styles.css app.js core.js manifest.webmanifest sw.js "$BUILD/assets/"
cp -r icons "$BUILD/assets/"
bash android/prepare-font.sh
cp -r fonts "$BUILD/assets/"
if [[ -f android/native-cache/llama/LICENSE ]]; then cp android/native-cache/llama/LICENSE "$BUILD/assets/llama-LICENSE.txt"; fi
python3 - "$BUILD/assets/app.js" <<'PY'
from pathlib import Path
import sys
p=Path(sys.argv[1]); s=p.read_text()
s=s.replace("function download(name,data,type){", "function download(name,data,type){if(window.M4selfAndroid){window.M4selfAndroid.exportFile(name,type,data);return;}")
s=s.replace("case 'report-copy':try{", "case 'report-copy':if(window.M4selfAndroid){window.M4selfAndroid.copyText(report(state,false));break;}try{")
s=s.replace("if('serviceWorker' in navigator)", "if(!window.M4selfAndroid && 'serviceWorker' in navigator)")
s=s.replace("labelChip('PWA')", "labelChip('Android APK')")
s=s.replace("Данные хранятся в этом браузере.", "Данные хранятся в этом приложении.")
s=s.replace("В Chrome откройте меню ⋮ → «Установить приложение» или «Добавить на главный экран».", "Приложение установлено на Android.")
# Remove standalone browser installation CTA from Android.
s=s.replace("case 'install':if(installPrompt)", "case 'install':if(window.M4selfAndroid){toast('Приложение уже установлено');break;}if(installPrompt)")
p.write_text(s)
PY
node --check "$BUILD/assets/app.js"
"$TOOLS/aapt2" compile --dir android/res -o "$BUILD/resources.zip"
"$TOOLS/aapt2" link -I "$PLATFORM" --manifest android/AndroidManifest.xml \
  -A "$BUILD/assets" --java "$BUILD/gen" -o "$BUILD/unsigned.apk" "$BUILD/resources.zip"
javac -encoding UTF-8 -source 8 -target 8 -classpath "$PLATFORM" -d "$BUILD/classes" android/src/*.java "$BUILD/gen/app/m4self/planner/R.java"
jar cf "$BUILD/classes.jar" -C "$BUILD/classes" .
"$TOOLS/d8" --release --min-api 26 --lib "$PLATFORM" --output "$BUILD/dex" "$BUILD/classes.jar"
(cd "$BUILD/dex" && zip -q -j "$BUILD/unsigned.apk" classes.dex)
if [[ -f android/native-cache/build/libm4selfai.so ]]; then
  mkdir -p "$BUILD/native/lib/arm64-v8a"
  cp android/native-cache/build/libm4selfai.so "$BUILD/native/lib/arm64-v8a/"
  (cd "$BUILD/native" && zip -q "$BUILD/unsigned.apk" lib/arm64-v8a/libm4selfai.so)
fi
"$TOOLS/zipalign" -f -p 4 "$BUILD/unsigned.apk" "$BUILD/aligned.apk"
# CI produces an unsigned aligned APK. The signing key is never part of the repository.
if [[ -n "${M4SELF_KEYSTORE:-}" ]]; then
  "$TOOLS/apksigner" sign --ks "$M4SELF_KEYSTORE" --ks-key-alias "${M4SELF_ALIAS:-m4self}" \
     --ks-pass env:M4SELF_STOREPASS --key-pass env:M4SELF_KEYPASS --out "$BUILD/m4self.apk" "$BUILD/aligned.apk"
else
  # Temporary per-build key for test distribution (not a stable release key).
  keytool -genkeypair -keystore "$BUILD/test-signing.p12" -storetype PKCS12 \
    -storepass android -keypass android -alias m4self -keyalg RSA -keysize 2048 -validity 3650 \
    -dname "CN=m4self Test Build"
  "$TOOLS/apksigner" sign --ks "$BUILD/test-signing.p12" --ks-key-alias m4self \
    --ks-pass pass:android --key-pass pass:android --out "$BUILD/m4self.apk" "$BUILD/aligned.apk"
fi
"$TOOLS/apksigner" verify --verbose --print-certs "$BUILD/m4self.apk"
"$TOOLS/aapt2" dump badging "$BUILD/m4self.apk"
