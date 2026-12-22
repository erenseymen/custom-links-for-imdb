#!/usr/bin/env bash
# Builds store packages from the extension's files (manifest.json, src/, icons/).
#   dist/<name>-<version>-chrome.zip   Chrome Web Store (browser_specific_settings removed)
#   dist/<name>-<version>-firefox.zip  addons.mozilla.org (manifest as-is)
#   dist/<name>-<version>-source.zip   git archive of HEAD
# <name> is the repo folder name. Run from anywhere in the repo.
set -euo pipefail

root="$(git rev-parse --show-toplevel)"
dist="$root/dist"
name="$(basename "$root")"
files=(manifest.json src icons LICENSE)
version="$(python3 -I -c 'import json,sys; print(json.load(open(sys.argv[1]))["version"])' "$root/manifest.json")"

rm -rf "$dist"
for target in chrome firefox; do
  mkdir -p "$dist/$target"
  (cd "$root" && cp -r "${files[@]}" "$dist/$target/")
done
# The SVG source and its renderer are not part of the extension.
rm -f "$dist"/*/icons/icon.svg "$dist"/*/icons/render.py

python3 -I - "$dist/chrome/manifest.json" <<'PY'
import json, sys
p = sys.argv[1]
m = json.load(open(p))
m.pop("browser_specific_settings", None)
with open(p, "w") as f:
    json.dump(m, f, indent=2, ensure_ascii=False)
    f.write("\n")
PY

for target in chrome firefox; do
  (cd "$dist/$target" && zip -qrX "$dist/$name-$version-$target.zip" . -x '.*')
done
git -C "$root" archive --format=zip -o "$dist/$name-$version-source.zip" HEAD

ls -l "$dist"/*.zip
