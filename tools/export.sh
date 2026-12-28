#!/bin/sh
set -eu
python3 tools/hide.py
for species in river sail; do
 for lod in near far; do
   SPECIES=$species RIVER_LOD=$lod blender -b -t 2 --python-exit-code 1 -P tools/river.py
 done
done
node tools/lint.mjs > docs/assets.json
