"""Keratin growth rings, marginal striae, micropores on a single plate."""
from terrapins import profiles
import numpy as np,sys
from scipy.ndimage import gaussian_filter
from PIL import Image
from pathlib import Path
def generate(p):
    y,x=np.indices((512,1024))/512
    rng=np.random.default_rng(p["seed"])
    grain=rng.normal(size=x.shape)
    drift=gaussian_filter(grain,8)*21
    a,b=x%1-.5,y-.5
    r=(np.abs(a*2)**3.5+np.abs(b*2)**3.5)**(1/3.5)
    q=r+.024*drift
    rings=np.sin(q*37+.09*grain)
    band=1.0 if p['asset']=="diamondback" else .39 if p["asset"]=="slider" else .12
    cracks=np.exp(-((np.sin(q*11)/.14)**2))*np.maximum(0,.98-r)
    v=np.where(x<1,208+16*drift+band*(41*rings-164*cracks)-np.maximum(0,r-.87)*146,206+7*drift+9*grain)
    h=np.where(x<1,.12*rings+grain*.047-1.4*cracks,.142*grain)
    n=np.stack([np.roll(h,1,1)-np.roll(h,-1,1),np.roll(h,-1,0)-np.roll(h,1,0),np.ones_like(x)*1.8],2)
    n/=np.linalg.norm(n,axis=2,keepdims=True)
    orm=np.stack([np.ones_like(x),np.where(x<1,.435,.64)+.06*h,np.zeros_like(x)],2)
    rgb=np.stack([v+3,v,v-5],2)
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
