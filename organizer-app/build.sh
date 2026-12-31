#!/usr/bin/env bash
# Builds a signed APK without Android Studio. See README.md for the packages it needs.
# Usage: KEYSTORE=... KEYSTORE_PASS_FILE=... ./build.sh
set -euo pipefail
cd "$(dirname "$0")"
ANDROID_JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
: "${KEYSTORE:?}" "${KEYSTORE_PASS_FILE:?}"
VERSION_NAME=${VERSION_NAME:-1.3.2} VERSION_CODE=${VERSION_CODE:-6} MIN=24 TARGET=34
B=$(mktemp -d); trap 'rm -rf "$B"' EXIT; mkdir -p "$B/classes" dist
aapt2 compile --dir res -o "$B/res.zip"
aapt2 link -I "$ANDROID_JAR" --manifest AndroidManifest.xml -A web \
  --min-sdk-version $MIN --target-sdk-version $TARGET --version-code "$VERSION_CODE" --version-name "$VERSION_NAME" \
  -o "$B/app.apk" "$B/res.zip"
javac -Xlint:-options -source 8 -target 8 -bootclasspath "$ANDROID_JAR" -d "$B/classes" java/eg/nidaa/organizer/*.java
dalvik-exchange --dex --min-sdk-version=$MIN --output="$B/classes.dex" "$B/classes"
(cd "$B" && zip -q -X app.apk classes.dex)
zipalign -f -p 4 "$B/app.apk" "$B/aligned.apk"
OUT="dist/nidaa-organizer-$VERSION_NAME.apk"
apksigner sign --ks "$KEYSTORE" --ks-pass "file:$KEYSTORE_PASS_FILE" --v4-signing-enabled false --out "$OUT" "$B/aligned.apk"
apksigner verify --verbose "$OUT" | head -5
ls -l "$OUT"
