"""Shared validated axial profiles for the model and dermis tools."""
import json,sys
from pathlib import Path
def profiles():
    data=json.loads(Path("src/sauropods.json").read_text())
    spec=json.loads(Path("tools/sauropods.json").read_text())
    if data["version"]!=1 or set(spec)!={p["asset"] for p in data["species"].values()}:raise ValueError("Unmatched sauropod")
    for name,model in data["species"].items():
        key=model["asset"]
        p={**spec[key],**model}
        for k,a,b in [("bulk",.88,1.123),("hump",-.32,.39),("neck",1.09,2.221),("reach",4.1,4.92),("tail",4,5.4),("step",.14,.27),("paw",.8,1.1),("dome",.04,.135),("band",3,14),("stride",1,2.2)]:
            if not a<=p[k]<=b:raise ValueError("Invalid "+key+" "+k)
        if len(p["coat"])!=3 or not all(.016<x<.555 for x in p["coat"]):raise ValueError("Invalid sauropod colour")
        yield name,p
if __name__=="__main__":
    from pebble import generate
    for _,p in profiles():
        if p["asset"] in sys.argv[1:]:generate(p)
