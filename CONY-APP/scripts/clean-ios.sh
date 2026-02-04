#!/bin/bash

echo "🧹 iOS 빌드 캐시 정리 시작..."

# 프로젝트 루트로 이동
cd "$(dirname "$0")/.."

echo "📦 Xcode DerivedData 삭제 중..."
rm -rf ~/Library/Developer/Xcode/DerivedData/ConyApp-*
rm -rf ~/Library/Developer/Xcode/DerivedData/*

echo "📦 Xcode 모듈 캐시 삭제 중..."
rm -rf ~/Library/Developer/Xcode/DerivedData/ModuleCache.noindex
rm -rf ~/Library/Caches/com.apple.dt.Xcode
rm -rf ~/Library/Developer/Xcode/Archives
rm -rf ~/Library/Developer/Xcode/iOS\ DeviceSupport

echo "📦 iOS Pods 및 빌드 폴더 삭제 중..."
cd ios
rm -rf Pods
rm -rf build
rm -rf ~/Library/Caches/CocoaPods
rm -f Podfile.lock 
rm -rf .xcode.env.local
rm -rf .xcode.env

echo "📦 CocoaPods 캐시 정리 중..."
pod cache clean --all 2>/dev/null || true
pod deintegrate 2>/dev/null || true

echo "📦 Xcode 프로젝트 캐시 정리 중..."
cd ..
rm -rf ios/*.xcworkspace/xcuserdata
rm -rf ios/*.xcodeproj/xcuserdata
rm -rf ios/*.xcodeproj/project.xcworkspace/xcuserdata

echo "📦 React Native 캐시 정리 중..."
cd ..
rm -rf node_modules
rm -rf $TMPDIR/react-*
rm -rf $TMPDIR/metro-*
rm -rf $TMPDIR/haste-*
rm -rf ios/Pods
rm -rf ios/build

echo "📦 Watchman 캐시 정리 중..."
watchman watch-del-all 2>/dev/null || true

echo "📦 Swift Package Manager 캐시 정리 중..."
rm -rf ~/Library/Caches/org.swift.swiftpm
rm -rf ~/Library/Developer/Xcode/DerivedData/ModuleCache.noindex

echo "✅ iOS 빌드 캐시 정리 완료!"
echo ""
echo "⚠️  Xcode를 완전히 종료한 후 다음 명령어를 실행하세요:"
echo "  1. npm install (또는 yarn install)"
echo "  2. cd ios && pod install --repo-update"
echo "  3. Xcode에서 Product > Clean Build Folder (Shift+Cmd+K)"
echo "  4. Xcode를 재시작한 후 빌드 시도"
