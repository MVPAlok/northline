#!/usr/bin/env bash
# Turn the film into WebP frames for the scroll-scrubbed hero.
#   npm run frames                      (uses source/film.mp4)
#   npm run frames -- source/other.mp4
#   STEP=1 npm run frames               (keep every frame; default keeps every 2nd)
# Desktop frames only. Writes public/frames/manifest.json so the code picks up the frame count automatically.
set -euo pipefail
VIDEO="${1:-source/film.mp4}"
[ -f "$VIDEO" ] || { echo "Put the film in source/film.mp4 first"; exit 1; }
OUT="public/frames"
STEP="${STEP:-2}"
rm -rf "$OUT/desktop"
mkdir -p "$OUT/desktop"

ffmpeg -v error -y -i "$VIDEO" -an -vf "select='not(mod(n\,$STEP))',scale=1280:-2" -vsync vfr -c:v libwebp -quality 86 -compression_level 4 "$OUT/desktop/f_%04d.webp"
# Phone frames (public/frames/mobile) are a separate 9:16 crop that follows the skier — they are not regenerated here.
ffmpeg -v error -y -i "$VIDEO" -frames:v 1 -vf "scale=1280:-2" -c:v libwebp -quality 85 public/poster.webp

COUNT=$(ls "$OUT/desktop" | wc -l | tr -d ' ')
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$VIDEO" 2>/dev/null || echo 0)
printf '{ "count": %s, "seconds": %s }\n' "$COUNT" "${DUR:-0}" > "$OUT/manifest.json"
echo "Extracted $COUNT frames from $VIDEO → $OUT (manifest written)"
