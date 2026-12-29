"""Joined runtime and workshop parameters. Only the runtime registry ships."""
from pathlib import Path
import json

def profiles():
    data=json.loads(Path("src/ichthyosaurs.json").read_text())
    shapes=json.loads(Path("tools/ichthyosaurs.json").read_text())
    if data["version"]!=1 or {p["asset"] for p in data["species"].values()}!=set(shapes):
        raise ValueError("Unmatched ichthyosaur master")
    for name,info in data["species"].items():
        p={**shapes[info["asset"]],**info}
        if p["domain"]!="水生" or p["extinct"] is not True:raise ValueError("Not a marine reconstruction")
        for k,lo,hi in [("length",.8,2.35),("waist",.51,.65),("reach",.085,.18),("hind",.05,.095),
                       ("crest",.06,.12),("dorsal",.39,.47),("fluke",.04,.14),("down",.015,.15),("sweep",.07,.14),
                       *((k,.72,1.3) for k in ("rostrum","orbit","bulk","girth","blade","drive"))]:
            if type(p.get(k)) not in (float,int) or not lo<=p[k]<=hi:raise ValueError(f"Invalid {name} {k}")
        if p["pattern"] not in ("slate","bars","cape") or type(p["seed"])!=int:raise ValueError("Invalid pattern")
        for k in ("ground","ink"):
            if len(p[k])!=3 or not all(type(v)==int and 0<=v<=255 for v in p[k]):raise ValueError("Invalid pigment")
        yield name,p
