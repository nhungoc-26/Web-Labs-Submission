#!/usr/bin/env bash
# Generates SYNTHETIC 60fps vertical placeholder clips (no real match footage).
# Usage: bash scripts/make-clips.sh   (requires ffmpeg)
set -euo pipefail
OUT="$(dirname "$0")/../client/public/clips"
mkdir -p "$OUT"
FONT="${FONT:-$(fc-match -f '%{file}' 'DejaVu Sans Mono:bold' 2>/dev/null || true)}"
i=0
for slug in himass-pnc-01 himass-d1-01 himass-d1-02 tanvuu-pnc-01 tanvuu-d1-01 tanvuu-d1-02; do
  hue=$(( (i * 55) % 360 ))
  label=$(echo "$slug" | tr 'a-z-' 'A-Z ')
  ffmpeg -loglevel error -y -f lavfi -i "testsrc2=size=540x960:rate=60:duration=6" \
    -vf "hue=h=${hue},drawbox=x=0:y=380:w=540:h=200:color=black@0.55:t=fill,drawtext=fontfile=${FONT}:text='DEMO CLIP · SYNTHETIC':x=(w-tw)/2:y=410:fontsize=34:fontcolor=white,drawtext=fontfile=${FONT}:text='${label}':x=(w-tw)/2:y=460:fontsize=30:fontcolor=0x38bdf8,drawtext=fontfile=${FONT}:text='%{n} f @60fps':x=(w-tw)/2:y=515:fontsize=26:fontcolor=0xa3e635" \
    -c:v libx264 -preset veryfast -crf 32 -pix_fmt yuv420p -movflags +faststart -an "$OUT/$slug.mp4"
  ffmpeg -loglevel error -y -ss 1 -i "$OUT/$slug.mp4" -frames:v 1 -q:v 6 "$OUT/$slug.jpg"
  i=$((i+1))
done
ls -la "$OUT"
