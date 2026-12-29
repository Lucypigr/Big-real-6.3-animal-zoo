"""Slow quadrupedal gait in small non-ceratopsid neoceratopsians."""
import json
from pathlib import Path
def profiles():
    runtime=json.loads(Path("src/ceratopsians.json").read_text())
    shapes=json.loads(Path("tools/ceratopsians.json").read_text())
    if runtime["version"]!=1 or set(shapes)!={p["asset"] for p in runtime["species"].values()}:raise ValueError("Unmatched frill")
    for name,info in runtime["species"].items():
        p={**info,**shapes[info["asset"]]}
        if p["domain"]!="陸地" or not p["extinct"]:raise ValueError(name)
        for k,a,c in [("length",1.8,3.1),("orbit",.061,.081),("frill",.05,.17),("brow",0,.12),("nose",0,.023),("flare",.084,.16),("cheek",0,.035),("jaw",.81,1.25),("ankle",.209,.273),("girth",.88,1.09),("tail",.7,1.7),("band",6,20)]:
            if not a<=p[k]<=c:raise ValueError(k)
        for k in ("coat","rim","face"):
            if len(p[k])!=3 or not all(.01<v<.91 for v in p[k]):raise ValueError(k)
        yield name,p
