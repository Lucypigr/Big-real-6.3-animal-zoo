"""Tail-club ankylosaur production profiles. Runtime keeps no art controls."""
import sys,json
from pathlib import Path
def profiles():
    runtime=json.loads(Path("src/ankylosaurs.json").read_text())
    shapes=json.loads(Path("tools/ankylosaurs.json").read_text())
    if runtime["version"]!=1 or set(shapes)!={p["asset"] for p in runtime["species"].values()}:
        raise ValueError("Unmatched ankylosaur")
    for name,info in runtime["species"].items():
        p={**info,**shapes[info["asset"]]}
        if p["domain"]!="陸地" or not p["extinct"]:raise ValueError(name)
        for k,a,c in [("length",4.8,6.9),("orbit",.047,.066),("ankle",.211,.239),("fore",.19,.214),
                ("club",.035,.07),("shank",.04,.056),("girth",.91,1.08),("band",6,18),
                ("sweep",.63,1.09),("keel",.014,.03),("stride",.65,.91),("thorn",.012,.057),("fin",.007,.031),("cheek",.022,.059)]:
            if type(p.get(k)) not in (int,float) or not a<=p[k]<=c:raise ValueError(k)
        if not all(type(p[k])==int for k in ("rows","seed")) or not 8<=p["rows"]<=11:
            raise ValueError("Invalid armour")
        for k in ("coat","rim","face"):
            if len(p[k])!=3 or not all(.01<v<.91 for v in p[k]):raise ValueError(k)
        yield name,p
if __name__=="__main__":
    from pebble import generate
    for _,p in profiles():
        if p["asset"] in sys.argv[1:]:generate(p)
