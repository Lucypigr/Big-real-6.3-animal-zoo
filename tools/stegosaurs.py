"""Paired-plate stegosaur production profiles. Runtime keeps no art controls."""
import sys,json
from pathlib import Path
def profiles():
    runtime=json.loads(Path("src/stegosaurs.json").read_text())
    shapes=json.loads(Path("tools/stegosaurs.json").read_text())
    if runtime["version"]!=1 or set(shapes)!={p["asset"] for p in runtime["species"].values()}:
        raise ValueError("Unmatched stegosaur")
    for name,info in runtime["species"].items():
        p={**info,**shapes[info["asset"]]}
        if p["domain"]!="陸地" or not p["extinct"]:raise ValueError(name)
        for k,a,c in [("length",3.4,4.6),("orbit",.031,.044),("ankle",.25,.29),("fore",.206,.246),
                ("shoulder",0,.17),("plate",.089,.186),("girth",.87,1.06),("band",6,18),
                ("sweep",.63,1.09),("blade",.017,.033),("stride",.59,.84)]:
            if type(p.get(k)) not in (int,float) or not a<=p[k]<=c:raise ValueError(k)
        if not all(type(p[k])==int for k in ("pairs","spines","terminal","seed")) or not (
            11<=p["pairs"]<=17 and 4<=p["spines"]<p["pairs"] and 2<=p["terminal"]<=3):
            raise ValueError("Invalid armour")
        for k,lo,hi in [("scapularReach",.04,.23),("rootWidth",.019,.044),("keel",.002,.011)]:
            if k in p and (type(p[k]) not in (float,int) or not lo<=p[k]<=hi):raise ValueError(k)
        for k in ("coat","rim","face"):
            if len(p[k])!=3 or not all(.01<v<.91 for v in p[k]):raise ValueError(k)
        yield name,p
if __name__=="__main__":
    from pebble import generate
    for _,p in profiles():
        if p["asset"] in sys.argv[1:]:generate(p)
