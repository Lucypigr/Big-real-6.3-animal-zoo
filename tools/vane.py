"""Tileable pennaceous feather barbs, procedural tangent-space PBR."""
import numpy as np
from PIL import Image
from pathlib import Path
Path('generated').mkdir(exist_ok=True)
v,u=np.indices((256,256))/256
u=u*2-1
f=np.cos(2*np.pi*(40*v+9*np.abs(u)+1.3*u*u))
shaft=np.exp(-1100*u*u)
h=.08*f+.32*shaft
normal=np.stack([np.roll(h,1,1)-np.roll(h,-1,1),np.roll(h,-1,0)-np.roll(h,1,0),np.ones_like(h)],2)
normal/=np.linalg.norm(normal,axis=2,keepdims=True)
orm=np.stack([np.ones_like(h),.59+.054*f-.18*shaft,np.zeros_like(h)],2)
for suffix,data in [('normal',.5+.5*normal),('orm',orm)]:
 Image.fromarray(np.uint8(data*255+.5)).save('generated/vane-'+suffix+'.png')
