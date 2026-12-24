#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p fonts
base='https://raw.githubusercontent.com/google/fonts/main/ofl/manrope'
if [[ ! -f fonts/Manrope.ttf ]]; then
  curl -fsSL --retry 2 "$base/Manrope%5Bwght%5D.ttf" -o fonts/Manrope.ttf
fi
if [[ ! -f fonts/OFL.txt ]]; then
  curl -fsSL --retry 2 "$base/OFL.txt" -o fonts/OFL.txt
fi
test "$(git hash-object fonts/Manrope.ttf)" = 75274da58537d6123b14f2cd0c355ad4681fc2b3
test "$(git hash-object fonts/OFL.txt)" = e271172a9ed0cddc895aabb6509f1c7d880b492d
