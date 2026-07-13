#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SVG="$ROOT/scripts/app-icon.svg"
MASTER="$ROOT/scripts/app-icon-1024.png"
IOS="$ROOT/ios/Bilflow/Images.xcassets/AppIcon.appiconset"
ANDROID="$ROOT/android/app/src/main/res"

echo "Rendering master icon..."
npx --yes @resvg/resvg-js-cli "$SVG" "$MASTER" --fit-width 1024 --fit-height 1024

echo "Generating iOS icons..."
cp "$MASTER" "$IOS/icon-1024.png"
sips -z 40 40 "$MASTER" --out "$IOS/icon-20@2x.png" >/dev/null
sips -z 60 60 "$MASTER" --out "$IOS/icon-20@3x.png" >/dev/null
sips -z 58 58 "$MASTER" --out "$IOS/icon-29@2x.png" >/dev/null
sips -z 87 87 "$MASTER" --out "$IOS/icon-29@3x.png" >/dev/null
sips -z 80 80 "$MASTER" --out "$IOS/icon-40@2x.png" >/dev/null
sips -z 120 120 "$MASTER" --out "$IOS/icon-40@3x.png" >/dev/null
sips -z 120 120 "$MASTER" --out "$IOS/icon-60@2x.png" >/dev/null
sips -z 180 180 "$MASTER" --out "$IOS/icon-60@3x.png" >/dev/null

echo "Generating Android icons..."
for size in mdpi:48 hdpi:72 xhdpi:96 xxhdpi:144 xxxhdpi:192; do
  density="${size%%:*}"
  px="${size##*:}"
  sips -z "$px" "$px" "$MASTER" --out "$ANDROID/mipmap-$density/ic_launcher.png" >/dev/null
  cp "$ANDROID/mipmap-$density/ic_launcher.png" "$ANDROID/mipmap-$density/ic_launcher_round.png"
done

echo "Done."
