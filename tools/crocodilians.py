import json
from pathlib import Path

def profiles():
    species=json.loads(Path("src/crocodilians.json").read_text())
    shapes=json.loads(Path("tools/crocodilians.json").read_text())
    if {p["asset"] for p in species.values()}!=set(shapes):
        raise ValueError("Unmatched crocodilian sculpture")
    for name,model in species.items():
        p={**model,**shapes[model["asset"]]}
        for k,lo,hi in [("chest",.9,1.12),("keel",.75,1.25),("limb",.87,1.15),
                        ("curl",.8,1.2),("bars",8,30),("inset",0,.02),
                        ("teeth",28,49),("stride",.43,.56)]:
            if type(p[k]) not in (int,float) or not lo<=p[k]<=hi:
                raise ValueError(f"{name} invalid {k}")
        for k,n,lo,hi in [("muzzle",4,.045,.19),("hide",3,.01,.5),("belly",3,.1,.78)]:
            if len(p[k])!=n or not all(lo<=v<=hi for v in p[k]):
                raise ValueError(f"{name} invalid {k}")
        if type(p["teeth"])!=int:raise ValueError(name)
        yield name,p["asset"],"river",p
