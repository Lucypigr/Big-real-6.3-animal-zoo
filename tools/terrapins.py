"""Emydid anatomy limits. Dimensions are fractions of nose-to-tail length."""
from pathlib import Path
import json
def profiles():
    runtime=json.loads(Path("src/terrapins.json").read_text())
    shapes=json.loads(Path("tools/terrapins.json").read_text())
    if runtime["version"]!=1 or set(shapes)!={p["asset"] for p in runtime["species"].values()}:raise ValueError("Terrapin manifest mismatch")
    for name,info in runtime["species"].items():
        p={**info,**shapes[info["asset"]]}
        if p["domain"]!="兩棲":raise ValueError(name)
        for k,a,c in [("length",.36,.57),("width",.2,.26),("height",.105,.2),("keel",0,.025),("face",.052,.08),("taper",0,.27),("paddle",.9,1.22)]:
            if not a<=p[k]<=c:raise ValueError(k)
        for k in ("accent","shell","skin"):
            if len(p[k])!=3 or not all(.01<v<.91 for v in p[k]):raise ValueError(k)
        yield name,p
