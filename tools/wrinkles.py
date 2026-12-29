"""Periodic hide with broad wrinkles, fine fissures and a neutral ivory swatch."""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from pathlib import Path
out=Path("generated")
out.mkdir(exist_ok=True)
rng=np.random.default_rng(9251)
h,w=512,1024
y,x=np.indices((h,w))
def layer(s):
 v=gaussian_filter(rng.standard_normal((h,w)),s,mode='wrap')
 return v/v.std()
wav=layer((8,12))
fold=np.exp(-8*np.sin(2*np.pi*27*y/h+.67*wav)**2)
depth=.074*layer(.81)+.122*layer(3.3)-.28*fold-.17*np.exp(-28*layer(4)**2)
dy=np.roll(depth,1,0)-np.roll(depth,-1,0)
dx=np.roll(depth,1,1)-np.roll(depth,-1,1)
normal=np.stack((dx,dy,np.full_like(dy,.788)),axis=-1)
normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
maps={"color":np.repeat((228+depth*77+wav*3)[:,:,None],3,axis=2),"normal":(normal+1)*127.5,
      "orm":np.stack((np.ones_like(dy),.783-.158*depth,np.zeros_like(dy)),axis=2)*255}
for k,a in maps.items():
 a[:32,:32]={"color":[255]*3,"normal":[128,128,255],"orm":[255,64,0]}[k]
 im=Image.fromarray(np.uint8(np.clip(a,0,255)))
 im.save(out/f"wrinkle-{k}.png")
 im.resize((256,128),Image.Resampling.LANCZOS).save(out/f"wrinkle-mid-{k}.png")
