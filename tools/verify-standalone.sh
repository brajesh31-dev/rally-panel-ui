#!/usr/bin/env bash
set -euo pipefail
while IFS= read -r d; do
  node "$d/verify.cjs"
done < <(node -e 'let fs=require("fs"); for (let d of require("./package.json").files) if (fs.existsSync(d+"/package.json")) console.log(d)')
