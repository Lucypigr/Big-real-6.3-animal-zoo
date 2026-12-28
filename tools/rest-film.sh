#!/bin/sh
# Seven real-time takes from tools/rest.mjs.
set -eu
src=${1:?missing frame directory}
dst=${2:?missing output mp4}
tmp=$(mktemp -d)
trap 'find "$tmp" -type l -delete; rmdir "$tmp"' EXIT
n=0
for action in 異齒龍草地 灣鱷草地 灣鱷池塘 錦鯉池塘 異齒龍互動 灣鱷互動 錦鯉互動; do
  for frame in "$src/$action"[0-9][0-9].jpg; do
    test -s "$frame"
    ln -s "$(realpath "$frame")" "$tmp/$n.jpg"
    n=$((n+1))
  done
done
test "$n" -eq 377
ffmpeg -loglevel error -y -framerate 10 -i "$tmp/%d.jpg" -an -c:v libx264 -threads 2 -pix_fmt yuv420p -crf 16 -movflags +faststart "$dst"
