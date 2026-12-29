"""Tileable brushed hair albedo, micro normals and packed roughness."""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from pathlib import Path
out=Path("generated")
out.mkdir(exist_ok=True)
rng=np.random.default_rng(381)
h,w=512,1024
y,x=np.indices((h,w))
fibres=gaussian_filter(rng.standard_normal((h,w)),(.48,5.2),mode="wrap")
tuft=gaussian_filter(rng.standard_normal((h,w)),(2,12),mode="wrap")
hair=fibres+.95*tuft
ny=np.roll(hair,1,0)-np.roll(hair,-1,0)
nx=np.roll(hair,1,1)-np.roll(hair,-1,1)
normal=np.stack((nx,ny,np.full_like(ny,1.3)),axis=-1)
normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
maps={"color":np.repeat((226+hair*95)[:,:,None],3,axis=2),"normal":(normal+1)*127.5,
      "orm":np.stack((np.ones_like(ny),.68+.21*hair,np.zeros_like(ny)),axis=2)*255}
for key,array in maps.items():
    array[:32,:32]={"color":[255]*3,"normal":[128,128,255],"orm":[255,51,0]}[key]
    img=Image.fromarray(np.uint8(np.clip(array,0,255)))
    img.save(out/f"dun-{key}.png")
    img.resize((256,128),Image.Resampling.LANCZOS).save(out/f"dun-mid-{key}.png")
