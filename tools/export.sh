#!/bin/sh
set -eu
python3 tools/hide.py
for species in river sail; do
 for lod in near mid far; do
   SPECIES=$species RIVER_LOD=$lod blender -b -t 2 --python-exit-code 1 -P tools/river.py
 done
done
for lod in near mid far;do RIVER_LOD=$lod blender -b -t 2 --python-exit-code 1 -P tools/koi.py; done
node tools/lint.mjs > docs/assets.json
