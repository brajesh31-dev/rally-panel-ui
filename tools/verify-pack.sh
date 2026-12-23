#!/usr/bin/env bash
set -euo pipefail
root="$PWD"
tmp="$(mktemp -d)";trap 'rm -rf "$tmp"' EXIT
export npm_config_cache="$tmp/cache"
while IFS= read -r d; do
  work="$tmp/install-${d//\//_}"
  mkdir -p "$work"
  (cd "$root/$d"; npm pack --offline --ignore-scripts --pack-destination "$work" >/dev/null)
  (cd "$work"; npm install --offline --ignore-scripts --no-audit --no-fund --no-save --no-package-lock ./*.tgz >/dev/null)
done < <(node -e 'let fs=require("fs"); for (let d of require("./package.json").files) if (fs.existsSync(d+"/package.json")) console.log(d); console.log(".")')
