"""Merge runtime metrics and offline-only carp sculpt parameters."""
import json
from pathlib import Path

def profiles():
    models=json.loads(Path("src/cyprinids.json").read_text())
    shapes=json.loads(Path("tools/cyprinids.json").read_text())
    if {m["asset"] for m in models.values()}!=set(shapes):
        raise ValueError("Unmatched carp profile")
    for name,m in models.items():
        shape=shapes[m["asset"]]
        if set(shape).intersection(m):
            raise ValueError("Duplicate runtime metric "+name)
        fin=shape["carp"]
        for key,lo,hi in [("front",.02,.15),("base",.09,.30),("arch",0,.032),
                          ("rays",8,24),("scales",25,51),("rows",20,42),("rim",5,62)]:
            if type(fin[key]) not in ((int,) if lo>=1 else (int,float)) or not lo<=fin[key]<=hi:
                raise ValueError("Invalid carp "+name+" "+key)
        if fin["rows"]%2 or fin["front"]-fin["base"]<-.19:
            raise ValueError("Carp seam or fin root "+name)
        m.update(shape)
    return models
