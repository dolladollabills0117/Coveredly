#!/usr/bin/env bash
# Rebuilds BOTH demos from the current code. Always run this after any app change that affects the demo.
#   1. GitHub Pages demo  -> docs/index.html + docs/404.html (commit and push to publish)
#   2. Phone demo         -> <out_dir>/coveredly-demo.html (publish to the phone demo link)
# Usage: scripts/build-demos.sh <out_dir>
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="${1:?usage: scripts/build-demos.sh <out_dir>}"
mkdir -p "$OUT"
TMP="$(mktemp -d "$OUT/build.XXXXXX")"
cp app.json "$TMP/app.json.bak"
restore() { cp "$TMP/app.json.bak" app.json; }
trap restore EXIT

setcfg() { python3 - "$1" <<'PY'
import json, sys
a = json.load(open('app.json')); e = a['expo']
e['plugins'] = [["expo-router", {"asyncRoutes": False}] if (p == "expo-router" or (isinstance(p, list) and p[0] == "expo-router")) else p for p in e.get('plugins', [])]
exp = e.setdefault('experiments', {})
if sys.argv[1]: exp['baseUrl'] = sys.argv[1]
else: exp.pop('baseUrl', None)
json.dump(a, open('app.json', 'w'), indent=2)
PY
}

setcfg /Coveredly
EXPO_OFFLINE=1 CI=1 npx expo export --platform web --output-dir "$TMP/pages" > "$TMP/pages.log" 2>&1
python3 -I scripts/build-demo-site.py "$TMP/pages" docs/index.html /Coveredly https://dolladollabills0117.github.io/Coveredly/
cp docs/index.html docs/404.html

setcfg ""
EXPO_OFFLINE=1 CI=1 npx expo export --platform web --output-dir "$TMP/phone" > "$TMP/phone.log" 2>&1
python3 -I scripts/build-phone-demo.py "$TMP/phone" "$OUT/coveredly-demo.html"

restore
trap - EXIT
rm -rf "$TMP"
echo "Both demos rebuilt. Publish $OUT/coveredly-demo.html to the phone demo link, and commit docs/."
