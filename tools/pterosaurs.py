"""Long tailed pterosaur registry and production limits."""
import json
from pathlib import Path
def profiles():
    data=json.loads(Path("src/pterosaurs.json").read_text())
    shapes=json.loads(Path("tools/pterosaurs.json").read_text())
    if data["version"]!=1 or set(shapes)!={p["asset"] for p in data["species"].values()}:raise ValueError("Unmatched pterosaur")
    for name,info in data["species"].items():
        p={**info,**shapes[info["asset"]]}
        if p["domain"]!="飛行" or p["extinct"] is not True:raise ValueError(name)
        for k,lo,hi in [("span",.95,1.76),("bill",1.6,2.85),("chord",.85,1.25),("sweep",.04,.25),("torso",.88,1.2),("tail",.96,1.45),("vane",.04,.16),("tooth",.015,.065),("teeth",8,31),("height",.03,.085),("crest",0,.03),("stroke",.7,1.15),("bars",1,9)]:
            if type(p.get(k)) not in (int,float) or not lo<=p[k]<=hi:raise ValueError(f"Invalid {name} {k}")
        for key in ("pelt","membrane","head"):
            if len(p[key])!=3 or not all(.01<v<.9 for v in p[key]):raise ValueError(f"Invalid pigment {key}")
        if not all(type(p[k])==int for k in ("teeth","bars","seed")):raise ValueError("Invalid counts")
        yield name,p
