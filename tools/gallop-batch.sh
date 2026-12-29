#!/usr/bin/env bash
set -eu
out=${OUT:-/tmp/run}
font=${FONT:-/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc}
args=()
filters=""
i=0
for species in 虎 花豹 美洲獅 雪豹; do
  dir="$out$species"
  if [ "${REUSE:-0}" != 1 ]; then
    SPECIES=$species OUT="$dir" URL=${URL:-http://127.0.0.1:4173} node tools/gallop.mjs
  fi
  node --input-type=module - "$dir" "$species" <<'JS'
import fs from "node:fs";
import assert from "node:assert/strict";
const frames=JSON.parse(fs.readFileSync(process.argv[2]+"/tracks.json"));
assert.equal(frames.length,50);
const chase=frames.filter(f=>f.action==="追逐");
assert.ok(chase.length && frames.some(f=>f.action==="伏低觀察"));
const phases=new Set(chase.map(f=>f.phase));
assert.ok(phases.size>1);
assert.ok(chase.every(f=>f.paws.length===4 && [...f.root,...f.paws.flat(),f.phase].every(Number.isFinite)));
const d=chase.slice(1).reduce((s,f,i)=>s+Math.hypot(...f.root.map((x,j)=>x-chase[i].root[j])),0);
assert.ok(d>0);
console.log(process.argv[3],chase[0].time,chase.length,phases.size,d);
JS
  args+=(-framerate 20 -i "$dir/frame%03d.jpg")
  filters+="[$i:v]pad=442:296:0:34:color=0x12251F,drawtext=fontfile=$font:text='$species':fontcolor=0xEEECDA:fontsize=16:x=16:y=8[v$i];"
  i=$((i+1))
done
ffmpeg -loglevel error -y "${args[@]}" -filter_complex "$filters[v0][v1][v2][v3]xstack=inputs=4:layout=0_0|w0_0|0_h0|w0_h0,format=yuv420p" -frames:v 50 -an -c:v libx264 -threads 2 -crf 16 -movflags +faststart "${VIDEO:-/tmp/gallop-batch.mp4}"
