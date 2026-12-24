#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
NDK="${ANDROID_NDK_HOME:-}"
if [[ ! -f "$NDK/build/cmake/android.toolchain.cmake" ]]; then NDK="$(find "$SDK/ndk" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -1)"; fi
test -f "$NDK/build/cmake/android.toolchain.cmake"
BASE="$PWD/android/native-cache"
mkdir -p "$BASE"
if [ ! -d "$BASE/llama/.git" ]; then git clone --depth 1 --branch b6000 https://github.com/ggml-org/llama.cpp.git "$BASE/llama"; fi
git -C "$BASE/llama" rev-parse HEAD
cmake -S android/native -B "$BASE/build" -G Ninja \
  -DLLAMA_SOURCE="$BASE/llama" -DCMAKE_BUILD_TYPE=Release \
  -DCMAKE_TOOLCHAIN_FILE="$NDK/build/cmake/android.toolchain.cmake" \
  -DANDROID_ABI=arm64-v8a -DANDROID_PLATFORM=android-26 -DANDROID_STL=c++_static
cmake --build "$BASE/build" --target m4selfai --parallel 4
test -f "$BASE/build/libm4selfai.so"

STRIP="$(find "$NDK/toolchains/llvm/prebuilt" -path '*/bin/llvm-strip' -type f | head -1)"
if [[ -x "$STRIP" ]]; then "$STRIP" --strip-unneeded "$BASE/build/libm4selfai.so"; fi
