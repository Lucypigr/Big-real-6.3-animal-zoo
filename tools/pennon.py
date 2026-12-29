"""Procedural feather ribs with directional barbs, speckle, body down and exposed skin."""
from dromaeosaurs import profiles
import numpy as np,sys
from scipy.ndimage import gaussian_filter
from PIL import Image
from pathlib import Path
def generate(p):
    y,x=np.indices((512,1024));rng=np.random.default_rng(p["seed"])
    grain=rng.normal(size=x.shape)
    drift=gaussian_filter(grain,6)*18
    u=x/512;v=1-y/512
    ridge=np.exp(-((u-1.5)/.025)**2)
    barbs=np.sin(2*np.pi*(v*69-np.abs(u-1.5)*21+.26*drift+.051*grain))
    down=gaussian_filter(grain,(.62,3.6))*6
    bands=np.cos(2*np.pi*(p["band"]*u+.19*np.sin(7*v)+.073*drift))
    v=np.where(u<1,202+12*down+17*drift+19*bands,203+13*drift+23*barbs+41*ridge)
    h=np.where(u<1,.161*down+.044*grain,.12*barbs+.679*ridge)
    n=np.stack([np.roll(h,1,1)-np.roll(h,-1,1),np.roll(h,-1,0)-np.roll(h,1,0),np.ones_like(x)*1.81],2)
    n/=np.linalg.norm(n,axis=2,keepdims=True)
    orm=np.stack([np.ones_like(x),.695+.085*h,np.zeros_like(x)],2)
    rgb=np.stack([v+3,v+1,v-4],2)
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
