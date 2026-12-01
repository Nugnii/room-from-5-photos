#!/bin/bash
# Собирает приложение для Mac из ../index.html: bash mac.sh <куда>
set -euo pipefail
D="$(cd "$(dirname "$0")" && pwd)"; OUT="$1"; A="$OUT/Peregovornaya 3D.app"; T="$(mktemp -d)"
rm -rf "$A"; mkdir -p "$A/Contents/MacOS" "$A/Contents/Resources"
for arch in arm64 x86_64; do swiftc -O -target $arch-apple-macos13 "$D/mac.swift" -o "$T/$arch"; done
lipo -create "$T/arm64" "$T/x86_64" -output "$A/Contents/MacOS/peregovornaya"
cp "$D/../index.html" "$A/Contents/Resources/peregovornaya-3d.html"
# иконка — официальный знак без надписи
python3 - "$D/avatar.svg" "$T/i.iconset" <<'E'
import os, sys, pymupdf
os.makedirs(sys.argv[2]); p = pymupdf.open(sys.argv[1])[0]
for s in (16, 32, 128, 256, 512):
    for k in (1, 2):
        m = s * k / p.rect.width; p.get_pixmap(matrix=pymupdf.Matrix(m, m)).save(f'{sys.argv[2]}/icon_{s}x{s}{"@2x" if k == 2 else ""}.png')
E
iconutil -c icns "$T/i.iconset" -o "$A/Contents/Resources/icon.icns"
cat > "$A/Contents/Info.plist" <<'E'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleExecutable</key><string>peregovornaya</string><key>CFBundleIdentifier</key><string>pl.b2b4u.peregovornaya3d</string>
<key>CFBundleName</key><string>Переговорная 3D</string><key>CFBundleIconFile</key><string>icon</string><key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>0.1.0</string><key>CFBundleVersion</key><string>1</string><key>LSMinimumSystemVersion</key><string>13.3</string><key>NSHighResolutionCapable</key><true/>
</dict></plist>
E
codesign --force --sign - "$A"
echo "$A"
