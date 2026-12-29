"""Skin atlas. Left panel brushed pycnofibres, right tension lines and soft pigmentation."""
from pterosaurs import profiles
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from pathlib import Path
import sys
def generate(p):
    H,W=512,1024
    y,x=np.indices((H,W),dtype=float)
    rng=np.random.default_rng(p["seed"])
    def noise(sigma):
        a=gaussian_filter(rng.normal(size=x.shape),sigma,mode="wrap")
        return a/a.std()
    u,v=x/512-1,1-y/H
    ripple=noise(9)
    grain=noise((.42,4.1))
    fibre=np.cos(2*np.pi*(u*103+v*9+.18*ripple+.65*np.sin(8*v+4*u)))
    vein=np.maximum(0,np.cos(2*np.pi*(u*9+v+.06*ripple)))**27
    bars=np.sin(2*np.pi*(p["bars"]*u+v*.26+.035*ripple))
    web=191+22*bars+8*ripple+5*fibre-19*vein+28*v
    coat=213+16*grain+11*ripple
    light=np.where(u>0,web,coat)
    rgb=np.stack([light+5,light+2,light],axis=2)
    relief=np.where(u>0,fibre*.062+.36*vein+.015*grain,grain*.139)
    normal=np.stack([np.roll(relief,1,1)-np.roll(relief,-1,1),np.roll(relief,-1,0)-np.roll(relief,1,0),np.ones_like(x)*1.65],axis=2)
    normal/=np.linalg.norm(normal,axis=2,keepdims=True)
    orm=np.stack((np.ones_like(x),np.where(u>0,.49,.74)+relief*.129,np.zeros_like(x)),axis=2)
    for name,data,pad in (("color",rgb,[255]*3),("normal",127.5*(1+normal),[128,128,255]),("orm",orm*255,[255,75,0])):
        data[-24:,:24]=pad
        img=Image.fromarray(np.clip(data,0,255).astype("uint8"))
        out=Path("generated")
        out.mkdir(exist_ok=True)
        img.save(out/(p["asset"]+"-"+name+".png"))
        img.resize((256,128),Image.Resampling.LANCZOS).save(out/(p["asset"]+"-mid-"+name+".png"))
if __name__=="__main__":
    for _,p in profiles():
        if p["asset"] in sys.argv[1:]:generate(p)
