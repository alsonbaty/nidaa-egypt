#!/usr/bin/env bash
# Builds a signed APK without Android Studio. See README.md for the packages it needs.
# Usage: KEYSTORE=... KEYSTORE_PASS_FILE=... ./build.sh
set -euo pipefail
cd "$(dirname "$0")"
ANDROID_JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
: "${KEYSTORE:?}" "${KEYSTORE_PASS_FILE:?}"
VERSION_NAME=${VERSION_NAME:-2.4.1} VERSION_CODE=${VERSION_CODE:-8} MIN=24 TARGET=34
B=build; rm -rf "$B"; mkdir -p "$B/classes" dist
node tools/build-web.mjs app/src/main/assets/index.html
aapt2 compile --dir app/src/main/res -o "$B/res.zip"
aapt2 link -0 mp4 -I "$ANDROID_JAR" --manifest app/src/main/AndroidManifest.xml -A app/src/main/assets \
  --min-sdk-version $MIN --target-sdk-version $TARGET --version-code "$VERSION_CODE" --version-name "$VERSION_NAME" \
  -o "$B/app.apk" "$B/res.zip"
javac -Xlint:-options -source 8 -target 8 -bootclasspath "$ANDROID_JAR" -d "$B/classes" app/src/main/java/eg/nidaa/app/*.java
dalvik-exchange --dex --min-sdk-version=$MIN --output="$B/classes.dex" "$B/classes"
(cd "$B" && zip -q -X app.apk classes.dex)
zipalign -f -p 4 "$B/app.apk" "$B/aligned.apk"
OUT="dist/nidaa-$VERSION_NAME.apk"
apksigner sign --ks "$KEYSTORE" --ks-pass "file:$KEYSTORE_PASS_FILE" --out "$OUT" "$B/aligned.apk"
apksigner verify --verbose "$OUT" | head -5
ls -l "$OUT"
