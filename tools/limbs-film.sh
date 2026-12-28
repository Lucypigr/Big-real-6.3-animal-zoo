#!/bin/sh
# Three 2.4 second views using tools/limbs.mjs at 20 frames per second.
set -eu
src=${1:?missing frame directory}
dst=${2:?missing output mp4}
tmp=$(mktemp -d)
trap 'find "$tmp" -type l -delete; rmdir "$tmp"' EXIT
n=0
for action in 灣鱷 異齒龍 水中; do
  for frame in "$src/$action"[0-9][0-9].jpg; do
    test -s "$frame"
    ln -s "$(realpath "$frame")" "$tmp/$n.jpg"
    n=$((n+1))
  done
done
test "$n" -eq 144
ffmpeg -loglevel error -y -framerate 20 -i "$tmp/%d.jpg" -an -c:v libx264 -threads 2 -pix_fmt yuv420p -crf 16 -movflags +faststart "$dst"
