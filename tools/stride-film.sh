#!/bin/sh
# Rendered simulation replay. 3 samples per 100 ms tick in both directories.
set -eu
old=${1:?baseline frames}
new=${2:?candidate frames}
out=${3:?mp4 path}
for dir in "$old" "$new";do
  test -s "$dir/frame0338.jpg"
done
font=/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc
ffmpeg -loglevel error -y -framerate 30 -i "$old/frame%04d.jpg" -framerate 30 -i "$new/frame%04d.jpg" -filter_complex "
[0:v]pad=552:388:0:44:color=0x12251F,drawtext=fontfile=$font:text='0.1.4   /   原始步態':fontcolor=0xEEECDA:fontsize=21:x=18:y=10[a];
[1:v]pad=552:388:0:44:color=0x12251F,drawtext=fontfile=$font:text='0.1.5   /   轉向與接地':fontcolor=0xEEECDA:fontsize=21:x=18:y=10[b];
[a][b]hstack=inputs=2,format=yuv420p" -frames:v 339 -an -c:v libx264 -threads 3 -crf 17 -movflags +faststart "$out"
