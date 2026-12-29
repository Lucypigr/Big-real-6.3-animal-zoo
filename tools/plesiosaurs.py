"""Long-necked marine reptiles. Normalized axial landmarks and paired hydrofoils."""
import json
from pathlib import Path
import sys

def profiles():
    data=json.loads(Path("src/plesiosaurs.json").read_text())
    shapes=json.loads(Path("tools/plesiosaurs.json").read_text())
    if data["version"]!=1 or {p["asset"] for p in data["species"].values()}!=set(shapes):
        raise ValueError("Mismatched marine reptile profiles")
    for name,info in data["species"].items():
        p={**shapes[info["asset"]],**info}
        if p["domain"]!="水生" or p["extinct"] is not True:raise ValueError(name)
        for k,lo,hi in [("length",1.45,3.65),("skull",.07,.12),("shoulder",.42,.53),("hip",.7,.79),
                       ("girth",.08,.13),("depth",.067,.108),("throat",.019,.039),("fore",.16,.23),
                       ("hind",.15,.23),("chord",.07,.11),("sweep",.07,.14),("lag",.97,2),("rudder",0,.023)]:
            if type(p.get(k)) not in (float,int) or not lo<=p[k]<=hi:raise ValueError(f"Invalid {name} {k}")
        if p["hip"]-p["shoulder"]<.21:raise ValueError("Overlapping girdles")
        if p["pattern"] not in ("slate","bars","cape") or type(p["seed"])!=int:raise ValueError("Invalid pattern")
        for k in ("ground","ink"):
            if len(p[k])!=3 or not all(type(v)==int and 0<=v<=255 for v in p[k]):raise ValueError("Invalid pigment")
        yield name,p

if __name__=="__main__":
    from pelagic import skin
    for _,p in profiles():
        if p["asset"] in sys.argv[1:]:skin(p)
