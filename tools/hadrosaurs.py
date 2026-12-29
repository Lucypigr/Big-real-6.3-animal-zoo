"""Tall-hipped hadrosaur production profiles. Runtime keeps no art controls."""
import sys,json
from pathlib import Path
def profiles():
    runtime=json.loads(Path("src/hadrosaurs.json").read_text())
    shapes=json.loads(Path("tools/hadrosaurs.json").read_text())
    if runtime["version"]!=1 or set(shapes)!={p["asset"] for p in runtime["species"].values()}:
        raise ValueError("Unmatched hadrosaur")
    for name,info in runtime["species"].items():
        p={**info,**shapes[info["asset"]]}
        if p["domain"]!="陸地" or not p["extinct"]:raise ValueError(name)
        for k,a,c in [("length",7.3,9.2),("orbit",.023,.03),("ankle",.245,.292),("fore",.207,.232),
                ("bill",.021,.04),("girth",.9,1.091),("band",6,18),("lift",.17,.28),
                ("sweep",.63,1.09),("stride",.95,1.28),("fin",.012,.031)]:
            if type(p.get(k)) not in (int,float) or not a<=p[k]<=c:raise ValueError(k)
        bounds={"pipe":(.117,.148),"helmet":(.057,.076),"comb":(.019,.034)}
        if p["kind"] not in bounds or type(p["seed"])!=int:raise ValueError("Invalid crest")
        lo,hi=bounds[p["kind"]]
        if not lo<=p["crest"]<=hi:raise ValueError("Crest length")
        for k in ("coat","rim","face"):
            if len(p[k])!=3 or not all(.01<v<.91 for v in p[k]):raise ValueError(k)
        yield name,p
if __name__=="__main__":
    from pebble import generate
    for _,p in profiles():
        if p["asset"] in sys.argv[1:]:generate(p)
