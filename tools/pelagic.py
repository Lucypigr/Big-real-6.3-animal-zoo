"""Speculative pelagic countershading, mottled chromatophores and fine longitudinal grain."""
import sys
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image
from ichthyosaurs import profiles

def skin(p):
    H,W=512,1024
    y,x=np.indices((H,W))
    a=(1-(y+.5)/H)*2*np.pi
    u=((x+.5)/W-.003)/.95
    z=-np.cos(a)
    rng=np.random.default_rng(p["seed"])
    def clamp(v): return np.clip(v,0,1)
    def mix(v,a,b): return a+(np.asarray(b)-a)*v[...,None]
    def noise(width):
        n=gaussian_filter(rng.normal(size=(H,W)),width,mode="wrap")
        return n/n.std()
    cloud=noise(11)
    pore=noise(.77)

    band=clamp(.56+z*.73+.038*cloud+.021*pore)
    edge=clamp((z+.29+.051*cloud+.03*np.sin(u*18))*5)
    if p["pattern"]=="bars":
        ink=clamp(.64+np.sin(u*88+z*3+.31*cloud))*.73*band
    elif p["pattern"]=="cape":
        ink=clamp((z-.13+.21*np.cos(u*8)+.033*cloud)*5)*.88
    else:
        ink=clamp(z*.53+.064*cloud+.091*pore)
    flank=mix(ink,np.array(p["ground"]),np.array(p["ink"]))
    body=mix(edge,[213,218,209],flank)
    relief=.106*noise((.92,3.45))+.041*pore+.017*np.sin(a*144+cloud)
    rgb=body+(5.8*cloud+3.7*pore+4*relief)[...,None]
    nx=np.roll(relief,1,1)-np.roll(relief,-1,1)
    ny=np.roll(relief,-1,0)-np.roll(relief,1,0)
    normal=np.stack((nx,ny,np.full_like(nx,2.45)),axis=2)
    normal/=np.linalg.norm(normal,axis=2,keepdims=True)
    orm=np.stack((np.ones_like(a),.365+.104*relief+.018*cloud,np.zeros_like(a)),axis=2)
    for suffix,data,pad in (("color",rgb,[255]*3),("normal",127.5*(1+normal),[128,128,255]),("orm",255*orm,[255,92,0])):
        data[:,983:]=pad
        im=Image.fromarray(np.clip(data,0,255).astype("uint8"))
        out=Path("generated")
        out.mkdir(exist_ok=True)
        im.save(out/(p["asset"]+"-"+suffix+".png"))
        im.resize((256,128),Image.Resampling.LANCZOS).save(out/(p["asset"]+"-mid-"+suffix+".png"))
if __name__=="__main__":
    for _,p in profiles():
        if p["asset"] in sys.argv[1:]:skin(p)
