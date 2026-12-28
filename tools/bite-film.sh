#!/bin/sh
# Pass the OUT directory from tools/bite.mjs. The six clips retain the
# simulation's own 10 Hz cadence, including settling after each swallow.
set -eu
src=${1:?missing frame directory}
dst=${2:?missing output mp4}
tmp=$(mktemp -d)
trap 'find "$tmp" -type l -delete; rmdir "$tmp"' EXIT
n=0
for action in 灣鱷進食 異齒龍進食 灣鱷飲水 異齒龍飲水 異齒龍飲水low 異齒龍飲水high; do
  for frame in "$src/$action"[0-9][0-9].jpg; do
    test -s "$frame"
    ln -s "$(realpath "$frame")" "$tmp/$n.jpg"
    n=$((n+1))
  done
done
test "$n" -eq 190
ffmpeg -loglevel error -y -framerate 10 -i "$tmp/%d.jpg" -an -c:v libx264 -threads 2 -pix_fmt yuv420p -crf 16 -movflags +faststart "$dst"
