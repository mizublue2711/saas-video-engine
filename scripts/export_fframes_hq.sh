#!/usr/bin/env bash
# Reusable high-quality mezzanine exporter for any FFrames crate under pipelines/fframes/*.
#
# Usage:
#   scripts/export_fframes_hq.sh <crate_dir> <output_mp4> [fps=30] [crf=11]
#
# Behavior:
#   1. Builds the crate's default binary in --release mode.
#   2. If FFRAMES_NATIVE_H264=1 and the crate enables native h264, attempts 1-step native
#      render and validates codec=h264 + color_space=bt709 + 0 audio streams.
#   3. Otherwise (default for Remotion Showreel mezzanine fidelity: true BT.709 RGB->YUV,
#      unclamped CRF 11, -g 15, -an), renders all lossless PNG frames into /tmp/fframes_hq_$$,
#      encodes once with FFmpeg libx264, and automatically cleans up /tmp/fframes_hq_$$.
#   4. Strictly NEVER applies deband blur=1 or noise=alls=2.

set -euo pipefail

export PATH="$HOME/.cargo/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"

if [[ $# -lt 2 ]]; then
  echo "Usage: $0 <crate_dir> <output_mp4> [fps=30] [crf=11]" >&2
  exit 1
fi

CRATE_DIR="${1%/}"
OUTPUT_MP4="$2"
FPS="${3:-30}"
CRF="${4:-11}"

if [[ ! -f "$CRATE_DIR/Cargo.toml" ]]; then
  echo "[error] Cargo.toml not found in $CRATE_DIR" >&2
  exit 1
fi

# Extract package name (default binary name) from Cargo.toml
BIN_NAME="$(awk -F'"' '/^name[[:space:]]*=/{print $2; exit}' "$CRATE_DIR/Cargo.toml")"
if [[ -z "$BIN_NAME" ]]; then
  echo "[error] Could not determine binary name from $CRATE_DIR/Cargo.toml" >&2
  exit 1
fi

echo "[export_fframes_hq] crate=$CRATE_DIR bin=$BIN_NAME fps=$FPS crf=$CRF"
echo "[export_fframes_hq] output=$OUTPUT_MP4"

# 1. Build release binary
cargo build --release --manifest-path "$CRATE_DIR/Cargo.toml" --bin "$BIN_NAME"
BIN_PATH="$CRATE_DIR/target/release/$BIN_NAME"
if [[ ! -x "$BIN_PATH" ]]; then
  echo "[error] Built binary not found at $BIN_PATH" >&2
  exit 1
fi

mkdir -p "$(dirname "$OUTPUT_MP4")"

# 2. Optional 1-step native H.264 HQ path (validated for h264 + bt709 + no audio)
if [[ "${FFRAMES_NATIVE_H264:-0}" == "1" ]] && grep -q '"h264"' "$CRATE_DIR/Cargo.toml"; then
  echo "[export_fframes_hq] Trying native 1-step H.264 export..."
  if "$BIN_PATH" render -o "$OUTPUT_MP4"; then
    CODEC="$(ffprobe -v error -select_streams v:0 -show_entries stream=codec_name -of default=nw=1:nk=1 "$OUTPUT_MP4" || true)"
    CSPACE="$(ffprobe -v error -select_streams v:0 -show_entries stream=color_space -of default=nw=1:nk=1 "$OUTPUT_MP4" || true)"
    ASTREAMS="$(ffprobe -v error -select_streams a -show_entries stream=index -of csv=p=0 "$OUTPUT_MP4" | wc -l | tr -d ' ')"
    if [[ "$CODEC" == "h264" && "$CSPACE" == "bt709" && "$ASTREAMS" == "0" ]]; then
      echo "[export_fframes_hq] Native 1-step H.264 HQ export verified."
      ffprobe -v error -show_entries stream=codec_type,codec_name,width,height,pix_fmt,color_range,color_space,color_transfer,color_primaries,r_frame_rate,nb_frames,bit_rate -of default=noprint_wrappers=1 "$OUTPUT_MP4"
      exit 0
    fi
    echo "[export_fframes_hq] Native export did not meet strict mezzanine spec (codec=$CODEC, color_space=$CSPACE, audio_streams=$ASTREAMS); falling back to lossless PNG -> FFmpeg CRF $CRF."
  fi
fi

# 3. Lossless PNG sequence -> single-pass FFmpeg CRF mezzanine
TMP_DIR="/tmp/fframes_hq_$$"
cleanup() {
  rm -rf "$TMP_DIR"
}
trap cleanup EXIT
mkdir -p "$TMP_DIR"

# Query total frame count from fframes timeline --json
TOTAL_FRAMES="$(
  "$BIN_PATH" timeline --json 2>/dev/null | python3 -c '
import json, sys
try:
    data = json.load(sys.stdin)
    for key in ("total_frames", "frames", "duration_frames", "frame_count"):
        if key in data and isinstance(data[key], int) and data[key] > 0:
            print(data[key]); sys.exit(0)
    if "duration" in data and "fps" in data:
        print(int(round(float(data["duration"]) * float(data["fps"])))); sys.exit(0)
except Exception:
    pass
' 2>/dev/null || true
)"

if [[ -z "$TOTAL_FRAMES" || "$TOTAL_FRAMES" -le 0 ]]; then
  # Fallback: parse human-readable `timeline` output (e.g. "597 frames" or "19.90s")
  TOTAL_FRAMES="$(
    "$BIN_PATH" timeline 2>&1 | python3 -c '
import re, sys
txt = sys.stdin.read()
m = re.search(r"(\d+)\s+frames", txt)
if m:
    print(int(m.group(1))); sys.exit(0)
m = re.search(r"([0-9]+\.[0-9]+)s", txt)
if m:
    print(int(round(float(m.group(1)) * int(sys.argv[1])))); sys.exit(0)
' "$FPS" 2>/dev/null || true
  )"
fi

if [[ -z "$TOTAL_FRAMES" || "$TOTAL_FRAMES" -le 0 ]]; then
  echo "[error] Could not determine total frames from '$BIN_PATH timeline'" >&2
  exit 1
fi

echo "[export_fframes_hq] Rendering $TOTAL_FRAMES lossless PNG frames into $TMP_DIR ..."
BATCH=100
start=0
while [[ "$start" -lt "$TOTAL_FRAMES" ]]; do
  end=$((start + BATCH - 1))
  if [[ "$end" -ge "$TOTAL_FRAMES" ]]; then
    end=$((TOTAL_FRAMES - 1))
  fi
  args=()
  for ((i = start; i <= end; i++)); do
    args+=("${i}f")
  done
  "$BIN_PATH" frame "${args[@]}" -o "$TMP_DIR" >/dev/null
  start=$((end + 1))
done

for ((i = 0; i < TOTAL_FRAMES; i++)); do
  src="$TMP_DIR/${i}f.png"
  dst="$(printf '%s/frame_%04d.png' "$TMP_DIR" "$i")"
  if [[ ! -f "$src" ]]; then
    echo "[error] Missing rendered PNG frame: $src" >&2
    exit 1
  fi
  mv "$src" "$dst"
done

echo "[export_fframes_hq] Encoding single-pass CRF $CRF bt709 mezzanine -> $OUTPUT_MP4 ..."
ffmpeg -y -hide_banner -loglevel warning \
  -framerate "$FPS" -i "$TMP_DIR/frame_%04d.png" \
  -c:v libx264 -preset slow -crf "$CRF" -r "$FPS" -g 15 -keyint_min 15 \
  -pix_fmt yuv420p -color_range tv \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -bsf:v "h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1" \
  -an -movflags +faststart \
  "$OUTPUT_MP4"

echo "=== FFPROBE SUMMARY ==="
ffprobe -v error \
  -show_entries stream=codec_type,codec_name,width,height,pix_fmt,color_range,color_space,color_transfer,color_primaries,r_frame_rate,avg_frame_rate,nb_frames,duration,bit_rate \
  -of default=noprint_wrappers=1 \
  "$OUTPUT_MP4"
ls -lh "$OUTPUT_MP4"
