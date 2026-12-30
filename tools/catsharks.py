"""Life-size body profiles for the oviparous catshark master."""
import json
from pathlib import Path

def profiles():
    manifest=json.loads(Path("src/catsharks.json").read_text())
    shapes=json.loads(Path("tools/catsharks.json").read_text())
    if manifest["version"]!=1 or {p["asset"] for p in manifest["species"].values()}!=set(shapes):
        raise ValueError("Unmatched catshark master")
    out={}
    for name,m in manifest["species"].items():
        key=m["asset"]
        p={**m,**shapes[key]}
        for k,lo,hi in [
            ("length",.48,1.12), ("first",.48,.56), ("second",.64,.71), ("alar",0,.051),
            *((k,.75,1.35) for k in ("bulk","girth","snout","orbit","tail","height","lobe","drive"))]:
            if type(p.get(k)) not in (float,int) or not lo<=p[k]<=hi:
                raise ValueError(f"Invalid {key} {k}")
        if p["style"] not in ("fleck","band","rosette","chain","mottle") or type(p["seed"])!=int:
            raise ValueError(f"Invalid {key} texture")
        for field in ("ground","ink"):
            if len(p[field])!=3 or any(type(v)!=int or not 0<=v<=255 for v in p[field]):
                raise ValueError(f"Invalid {key} pigment")
        out[name]=p
    return out
