"""Procedural scale skin with pebbled cell edges, mottled bands and a frill panel."""
from ceratopsians import profiles
import numpy as np,sys
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
from PIL import Image
from pathlib import Path
def generate(p):
    y,x=np.indices((512,1024))
    rng=np.random.default_rng(p["seed"])
    grain=rng.normal(size=x.shape)
    mottled=gaussian_filter(grain,6)*18
    d=cKDTree(rng.random((9050,2))*[1024,512],boxsize=[1024,512]).query(np.stack([x,y],axis=2),k=2)[0]
    relief=np.tanh(.67*(d[:,:,1]-d[:,:,0]))
    pits=1-np.exp(-d[:,:,0]/6)
    h=.66*relief-.34*pits+grain*.047
    bands=np.sin(2*np.pi*p["band"]*(x/822)+.16*mottled+2*np.sin(y*.041))
    v=181+51*relief-36*pits+16*mottled+np.where(x<822,17*bands,15*np.sin(36*np.arctan2(x-924,y+22)))
    n=np.stack([np.roll(h,1,1)-np.roll(h,-1,1),np.roll(h,-1,0)-np.roll(h,1,0),np.ones_like(x)*1.74],2)
    n/=np.linalg.norm(n,axis=2,keepdims=True)
    orm=np.stack([np.ones_like(x),.647+.084*h,np.zeros_like(x)],2)
    rgb=np.stack([v+6,v+2,v-3],2)
    for name,data,pad in (("color",rgb,[255]*3),("normal",127.5*(1+n),[128,128,255]),("orm",orm*255,[255,75,0])):
        data[-24:,:24]=pad
        img=Image.fromarray(np.clip(data,0,255).astype("uint8"))
        out=Path("generated")
        out.mkdir(exist_ok=True)
        img.save(out/(p["asset"]+"-"+name+".png"))
        img.resize((256,128),Image.Resampling.LANCZOS).save(out/(p["asset"]+"-mid-"+name+".png"))
if __name__=="__main__":
    for _,p in profiles():
        if p["asset"] in sys.argv[1:]:generate(p)
