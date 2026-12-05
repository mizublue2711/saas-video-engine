#!/bin/bash
cd "$(dirname "$0")/.."
OUT=/Users/macbookpro/.gemini/antigravity/brain/91e065a4-c149-4c1a-943f-4c05308b7673/scratch
mkdir -p "$OUT"
for f in 100 300 494 495 854 855 1154 1155 1454 1455 1844; do
  npx remotion still src/index.ts PuffyMasterCommercial "$OUT/g$f.png" --frame=$f 2>&1 | tail -1
done
