"""Swimming squamates. Normalized axial landmarks and paired hydrofoils."""
import json
from pathlib import Path
import sys

def profiles():
    data=json.loads(Path("src/mosasaurs.json").read_text())
    shapes=json.loads(Path("tools/mosasaurs.json").read_text())
    if data["version"]!=1 or {p["asset"] for p in data["species"].values()}!=set(shapes):
        raise ValueError("Mismatched marine reptile profiles")
    for name,info in data["species"].items():
        p={**shapes[info["asset"]],**info}
        if p["domain"]!="水生" or p["extinct"] is not True:raise ValueError(name)
        for k,lo,hi in [("length",1.8,3.6),("skull",.125,.17),("shoulder",.235,.276),("hip",.517,.573),
                       ("girth",.049,.075),("depth",.052,.08),("orbit",.008,.019),("fore",.08,.12),
                       ("hind",.065,.088),("chord",.057,.086),("sweep",.04,.079),("drive",.88,1.18),
                       ("snout",.008,.015),("fluke",.057,.092),("tip",.09,.134)]:
            if type(p.get(k)) not in (float,int) or not lo<=p[k]<=hi:raise ValueError(f"Invalid {name} {k}")
        if p["shoulder"]-p["skull"]<.089 or p["tip"]<=p["fluke"]:raise ValueError("Invalid axial landmarks")
        if type(p["blunt"])!=bool or type(p["teeth"])!=int or not 11<=p["teeth"]<=19:raise ValueError("Invalid teeth")
        if p["pattern"] not in ("slate","bars","cape") or type(p["seed"])!=int:raise ValueError("Invalid pattern")
        for k in ("ground","ink"):
            if len(p[k])!=3 or not all(type(v)==int and 0<=v<=255 for v in p[k]):raise ValueError("Invalid pigment")
        yield name,p

if __name__=="__main__":
    from pelagic import skin
    import numpy as np
    from PIL import Image
    for _,p in profiles():
        if p["asset"] not in sys.argv[1:]:continue
        skin(p)
        # Staggered keeled scales; perturb the existing fine longitudinal grain.
        stem=Path("generated")/p["asset"]
        y,x=np.indices((512,1024))
        pitch=7 if p["blunt"] else 6
        v=y/6
        u=x/pitch+.5*(np.floor(v)%2)
        relief=np.sin(np.pi*(v%1))**2*np.sin(np.pi*(u%1))**4
        relief*=np.clip((969-x)/12,0,1)
        for channel in ("normal","color","orm"):
            a=Path(str(stem)+"-"+channel+".png")
            im=np.asarray(Image.open(a),dtype=float)
            if channel=="normal":
                im[:,:,0]-=np.gradient(relief,axis=1)*41
                im[:,:,1]+=np.gradient(relief,axis=0)*32
                n=im-127.5
                im=127.5*(1+n/np.linalg.norm(n,axis=2,keepdims=True))
            elif channel=="color":im+=relief[...,None]*12
            else:im[:,:,1]-=relief*11
            result=Image.fromarray(np.clip(im,0,255).astype("uint8"))
            result.save(a)
            result.resize((256,128),Image.Resampling.LANCZOS).save(Path(str(stem)+"-mid-"+channel+".png"))
