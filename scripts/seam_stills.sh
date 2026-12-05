#!/bin/bash
cd "$(dirname "$0")/.."
OUT=/Users/macbookpro/.gemini/antigravity/brain/91e065a4-c149-4c1a-943f-4c05308b7673/scratch
mkdir -p "$OUT"
for f in 0 824 825 832 1124 1125 1128 1424 1425 1814; do
  npx remotion still src/index.ts PuffyMasterCommercial "$OUT/f$f.png" --frame=$f 2>&1 | tail -1
done
