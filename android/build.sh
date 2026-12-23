#!/bin/bash
# Feasibility.apk를 만든다. 안드로이드 SDK(build-tools 35, android-35)와 JDK 11만 있으면 된다.
# 사용: android/build.sh [버전번호]   새로 설치할 때마다 번호를 올린다.
set -euo pipefail
cd "$(dirname "$0")"
SDK="${ANDROID_HOME:-$HOME/Library/Android/sdk}"; BT="$SDK/build-tools/35.0.0"; JAR="$SDK/platforms/android-35/android.jar"; V="${1:-1}"
if [ ! -f feasibility.keystore ]; then
  (umask 077; openssl rand -hex 24 > keystore.pass)
  keytool -genkeypair -keystore feasibility.keystore -storepass:file keystore.pass -alias feasibility -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Feasibility" 2>/dev/null
fi
W="$(mktemp -d)"; trap 'rm -rf "$W"' EXIT; mkdir -p "$W/gen" "$W/cls" "$W/dex"
"$BT/aapt2" compile --dir res -o "$W/res.zip"
"$BT/aapt2" link -o "$W/base.apk" -I "$JAR" --manifest AndroidManifest.xml --java "$W/gen" --min-sdk-version 24 --target-sdk-version 35 --version-code "$V" --version-name "1.$V" "$W/res.zip"
for f in aidl/android/support/customtabs/*.aidl; do "$BT/aidl" -Iaidl -p"$SDK/platforms/android-35/framework.aidl" -o"$W/gen" "$f"; done
javac -encoding UTF-8 -source 8 -target 8 -Xlint:-options -bootclasspath "$JAR:$BT/core-lambda-stubs.jar" -d "$W/cls" $(find "$W/gen" java -name '*.java')
"$BT/d8" --release --min-api 24 --lib "$JAR" --output "$W/dex" $(find "$W/cls" -name '*.class')
(cd "$W/dex" && zip -q "$W/base.apk" classes.dex)
"$BT/zipalign" -f 4 "$W/base.apk" "$W/aligned.apk"
"$BT/apksigner" sign --ks feasibility.keystore --ks-pass file:keystore.pass --out Feasibility.apk "$W/aligned.apk"
rm -f Feasibility.apk.idsig
"$BT/apksigner" verify --print-certs Feasibility.apk
