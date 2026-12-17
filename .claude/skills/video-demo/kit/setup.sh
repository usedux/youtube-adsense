#!/usr/bin/env bash
set -euo pipefail
KIT="$(cd "$(dirname "$0")" && pwd)"
DIR="${1:-$KIT/../../../../../youtube-adsense-demo}"
mkdir -p "$DIR"
DIR="$(cd "$DIR" && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

cp -rn "$KIT"/build.py "$KIT"/package.json "$KIT"/hyperframes.json "$KIT"/capture "$KIT"/compositions "$KIT"/tools "$KIT"/assets "$DIR"/
cd "$DIR"
mkdir -p assets/fonts renders
npm install --no-audit --no-fund
npx playwright install chromium

(cd "$TMP" && npm pack @fontsource/ibm-plex-sans@5 @fontsource/inter@5 @fontsource/roboto-mono@5 --silent >/dev/null)
for pkg in ibm-plex-sans inter roboto-mono; do
  mkdir -p "$TMP/$pkg" && tar xzf "$TMP"/fontsource-$pkg-*.tgz -C "$TMP/$pkg"
  cp "$TMP/$pkg"/package/files/$pkg-latin-{400,500,600,700}-normal.woff2 assets/fonts/
done

if [ ! -f assets/brand/anti-logo-intro.mp4 ]; then
  git clone -q --depth 1 --filter=blob:none --sparse https://github.com/usedux/anti-brandbook.git "$TMP/bb"
  git -C "$TMP/bb" sparse-checkout set anti_sign_intro
  node tools/render-logo-intro.mjs "$TMP/bb/anti_sign_intro/index.html"
fi
echo "ready: $DIR"
