"""Walking dromaeosaurids with folded wings and a raised second pedal digit."""
import json
from pathlib import Path
def profiles():
    runtime=json.loads(Path("src/dromaeosaurs.json").read_text())
    shapes=json.loads(Path("tools/dromaeosaurs.json").read_text())
    if runtime["version"]!=1 or set(shapes)!={p["asset"] for p in runtime["species"].values()}:raise ValueError("Unmatched runner")
    for name,info in runtime["species"].items():
        p={**info,**shapes[info["asset"]]}
        if p["domain"]!="陸地" or not p["extinct"]:raise ValueError(name)
        for k,a,c in [("length",1.55,3.5),("orbit",.03,.046),("hip",.249,.306),("arm",.065,.138),("quill",.088,.24),("spread",.65,1.16),("snout",0,.015),("skull",.028,.047),("girth",.84,1.19),("fan",.02,.066),("claw",.03,.054),("band",5,12)]:
            if not a<=p[k]<=c:raise ValueError(k)
        for k in ("coat","vane","face"):
            if len(p[k])!=3 or not all(.01<v<.91 for v in p[k]):raise ValueError(k)
        yield name,p
