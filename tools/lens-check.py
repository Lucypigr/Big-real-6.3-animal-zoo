"""Fixed 832x496 close-up regression. Compare the same pose and lens settings."""
from pathlib import Path
import json
import sys

import numpy as np
from PIL import Image

base, candidate = map(Path, sys.argv[1:])
report = {}

def inspect(path):
    with Image.open(path) as image:
        assert image.size == (832, 496), path
        luma = np.asarray(image.convert("RGB"), dtype=float).mean(axis=2)
    def detail(region):
        return round(float(abs(np.diff(region, axis=0)).mean()), 3)
    # Background upper-left, subject near centre. These are image regions,
    # not masks of the eyes, nor a substitute for visual inspection.
    return dict(white=int((luma >= 250).sum()), black=int((luma < 5).sum()),
                background=detail(luma[:120, :200]), centre=detail(luma[200:305, 342:457]))

for item in json.loads(Path("docs/assets.json").read_text()):
    name = item["file"]
    if name.endswith(("-mid.glb", "-far.glb")):
        continue
    before, plain, depth = (inspect(path) for path in (
        base / name.replace(".glb", ".jpg"),
        candidate / name.replace(".glb", ".jpg"),
        candidate / name.replace(".glb", "-depth.jpg")))
    assert plain["centre"] > 1 and plain["background"] > 1, name
    assert depth["background"] < plain["background"] * 0.70, name
    assert depth["centre"] > plain["centre"] * 0.8, name
    report[name] = dict(before=before, plain=plain, depth=depth)
assert report
print(json.dumps(report, indent=2))
