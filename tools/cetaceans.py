"""Paired lobe swimmer profiles, colour boundaries and wet dermis."""
import json, sys
from pathlib import Path

def profiles():
    data=json.loads(Path("src/cetaceans.json").read_text())
    shapes=json.loads(Path("tools/cetaceans.json").read_text())
    if data["version"]!=1 or {p["asset"] for p in data["species"].values()}!=set(shapes):
        raise ValueError("Mismatched odontocete profiles")
    for name,info in data["species"].items():
        p={**shapes[info["asset"]],**info}
        if p["domain"]!="水生" or p.get("extinct"):raise ValueError(name)
        for k,lo,hi in [("length",1.14,1.9),("skull",.19,.23),("shoulder",.228,.285),
                      ("girth",.076,.102),("depth",.081,.114),("eye",.09,.124),("fore",.103,.14),
                      ("chord",.059,.082),("sweep",.071,.115),("drive",.85,1.18),("dorsal",.474,.571),
                      ("height",.065,.101),("fluke",.143,.195),("tail",.094,.138),("curve",.026,.086),
                      ("blow",.142,.181),("melon",.05,.067),("beak",.009,.029),("round",.04,.9)]:
            if type(p.get(k)) not in (float,int) or not lo<=p[k]<=hi:raise ValueError(f"Invalid {name} {k}")
        if p["shoulder"]-p["skull"]<.031 or p["eye"]>=p["blow"] or p["skull"]<=p["blow"]:raise ValueError("Invalid skull")
        if type(p["seed"])!=int or len(p["ground"])!=3 or not all(type(v)==int and 0<=v<=255 for v in p["ground"]):
            raise ValueError("Invalid colour profile")
        yield name,p

def dermis(p):
    import numpy as np
    from scipy.ndimage import gaussian_filter
    from PIL import Image
    h,w=512,1024
    y,x=np.indices((h,w))
    u=((x+.5)/w-.003)/.95
    z=-np.cos(2*np.pi*(y+.5)/h)
    rng=np.random.default_rng(p["seed"])
    def mask(a,width=.029):return np.clip(a/width+.5,0,1)
    def mix(a,b,k):
        m=k[...,None]
        return a*(1-m)+np.asarray(b)*m
    def noise(sigma):
        n=gaussian_filter(rng.normal(size=(h,w)),sigma,mode="wrap")
        return n/n.std()
    grain=noise((.94,2.05))
    haze=noise(8.2)
    fleck=noise(1.08)
    edge=z+.008*haze+.004*grain
    white=[223,225,217]
    dark=p["ground"]
    if p["asset"]=="commerson":
        bib=mask(.21-u+.069*edge-.033*np.cos(z*6),.009)*mask(edge+.74)
        saddle=mask(u-.695+.209*mask(edge-.62,.45)+.042*edge,.01)
        belly=mask(.041-abs(u-.565),.011)*mask(-.94-edge)
        body=mix(white,dark,np.maximum.reduce([bib,saddle,belly]))
    elif p["asset"]=="hector":
        cap=mask(.162-u+.044*edge,.009)*mask(edge+.67)
        belt=mask(u-.681+.168*mask(edge-.78,.23),.013)
        bib=mask(-.527+.091*np.cos(11*u)-edge,.039)
        body=mix([137,151,158],white,bib)
        body=mix(body,dark,np.maximum(cap,belt))
    else:
        body=mix([154,164,167],dark,mask(edge-.038-.115*np.cos(8*u),.74))
        body=mix(body,white,mask(-edge-.42-.092*np.sin(u*16),.26))
        body-=mask(fleck-1.74,.46)[...,None]*mask(.351-abs(z))[...,None]*18
    # Curved dark bridle linking eye and flipper base.
    t=np.clip((u-p["eye"])/(p["shoulder"]-p["eye"]),0,1)
    stripe=mask(.061-abs(z+.126+.306*t+.048*np.sin(t*np.pi)),.053)
    strap=stripe*mask(u-p["eye"],.031)*mask(p["shoulder"]+.027-u,.027)
    body=mix(body,[24,28,37],strap*.74)
    rgb=body+(2.73*haze+1.58*fleck+1.2*grain)[...,None]
    relief=.045*grain+.013*fleck
    normals=np.stack([-np.gradient(relief,axis=1),np.gradient(relief,axis=0),np.ones_like(u)],axis=2)
    normals/=np.linalg.norm(normals,axis=2,keepdims=True)
    orm=np.stack([np.ones_like(u),.329+.012*haze+.039*relief,np.zeros_like(u)],axis=2)
    for slot,data,pad in (("color",rgb,[255]*3),("normal",127.5*(normals+1),[128,128,255]),("orm",255*orm,[255,88,0])):
        data[:,983:]=pad
        im=Image.fromarray(np.clip(data,0,255).astype("uint8"))
        out=Path("generated")
        out.mkdir(exist_ok=True)
        im.save(out/(p["asset"]+"-"+slot+".png"))
        im.resize((256,128),Image.Resampling.LANCZOS).save(out/(p["asset"]+"-mid-"+slot+".png"))
if __name__=="__main__":
    for _,p in profiles():
        if p["asset"] in sys.argv[1:]:dermis(p)
