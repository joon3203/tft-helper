#!/bin/zsh
# 롤체헬퍼.app 빌드 → TFTHelper 폴더에 생성 (index.html 옆에 있어야 함)
set -e
cd "$(dirname "$0")"
APP="../롤체헬퍼.app"
rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
swiftc -O -o "$APP/Contents/MacOS/TFTOverlay" main.swift -framework Cocoa -framework WebKit -framework Carbon
cat > "$APP/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>롤체헬퍼</string>
  <key>CFBundleDisplayName</key><string>롤체헬퍼</string>
  <key>CFBundleIdentifier</key><string>local.tfthelper.overlay</string>
  <key>CFBundleExecutable</key><string>TFTOverlay</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>1.0</string>
  <key>LSMinimumSystemVersion</key><string>12.0</string>
  <key>LSUIElement</key><true/>
  <key>NSHighResolutionCapable</key><true/>
</dict></plist>
PLIST
codesign --force --sign - "$APP" >/dev/null 2>&1 || true
echo "built: $(cd .. && pwd)/롤체헬퍼.app"
