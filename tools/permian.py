"""Normalized four-metre bind space. The game applies adult length and age."""
import json
from pathlib import Path

def stock():
    data=json.loads(Path("src/permian.json").read_text())
    shapes=json.loads(Path("tools/permian.json").read_text())
    if data["version"]!=1 or {p["asset"] for p in data["species"].values()}!=set(shapes):
        raise ValueError("Unmatched Permian sculpture")
    for name,p in data["species"].items():
        key=p["asset"]
        spec={**p,**shapes[key]}
        for attr,lo,hi in [("jaw",.43,1),("width",.6,1.2),("height",.52,1.25),
              ("ridge",.12,1.1),("power",.4,1),("lean",-.15,.27),("ribs",12,24),
              ("barrel",.8,1.3),("tail",.8,1.2),("limb",.8,1.2),("fang",.01,.09),
              ("stride",.48,.62),("length",1.9,4),("frequency",8,30),("curl",.6,1.3)]:
            if type(spec.get(attr)) not in (float,int) or not lo<=spec[attr]<=hi:
                raise ValueError(f"Invalid {key} {attr}")
        if type(spec.get("directHead",False))!=bool:raise ValueError(key)
        if type(spec["ribs"])!=int or type(spec["grazer"])!=bool:
            raise ValueError(key)
        for field in ["hide","stripe","edge"]:
            if len(spec[field])!=3 or not all(0<=v<=1 for v in spec[field]):
                raise ValueError(f"Invalid {key} {field}")
        yield name,key,"permian",spec

def skull(x,y,z,p):
    # The eye, orbit, lid, nostril and jaw share this same anterior transform.
    if x<=.68:return x,y,z
    t=min(1,(x-.68)/.26)
    a=t*t*(3-2*t)
    return (x+(1-p["jaw"])*(1.64-x)*t,
            y*(1+a*(p["width"]-1)),
            z+a*(z-.34)*(p["height"]-1))
