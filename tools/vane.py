"""Original feather atlas: mantle at left, individual remiges at right."""
import numpy as np
from PIL import Image
from pathlib import Path
from scipy.ndimage import gaussian_filter

Path('generated').mkdir(exist_ok=True)
rng=np.random.default_rng(7281)
n=512
v,u=np.indices((n,n))/n
v=1-v
# Staggered overlapping contours point towards the rump. Shorter nape
# feathers graduate into longer breast and back feathers.
row=v*18+1.3*np.sin(3*v)+.16*np.sin(u*4*np.pi)
s=u*27+.5*(np.floor(row)%2)+.09*np.sin(2*np.pi*(u*4+v*2))
x=(s%1)*2-1
q=row%1+.34*x*x
tip=q%1
rim=np.exp(-((tip-.95)/.06)**2)
root=np.exp(-((tip-.07)/.12)**2)
streak=np.exp(-x*x*19)
barbs=np.cos(2*np.pi*(8*row+2.4*abs(x)+.15*np.sin(s*7)))
grain=gaussian_filter(rng.standard_normal(u.shape),(.85,.45),mode="wrap")
value=rng.uniform(-.055,.055,(24,27))[np.int32(row)%24,np.int32(s)%27]
tone=.864+.067*rim-.18*root-.115*streak+.052*barbs+.045*grain+value
h=gaussian_filter(.35*tip+.24*rim-.23*root+.1*barbs+.05*grain,.65,mode="wrap")
# Preserve a neutral swatch for bare skin, beak, eyes and feet.
blank=(u<.027)&(v<.027)
tone[blank]=1
h[blank]=0
wing=u*2-1
f=np.cos(2*np.pi*(48*v+12*np.abs(wing)+1.3*wing*wing))
shaft=np.exp(-1300*wing*wing)
flight=.89+.085*f+.11*shaft+.035*grain-.12*wing**4
def normal(h):
    a=np.stack([np.roll(h,1,1)-np.roll(h,-1,1),np.roll(h,1,0)-np.roll(h,-1,0),np.ones_like(h)],2)
    return .5+.5*a/np.linalg.norm(a,axis=2,keepdims=True)
def orm(r):return np.stack([np.ones_like(r),r,np.zeros_like(r)],2)
for suffix,left,right in [('normal',normal(h),normal(.11*f+.32*shaft)),('orm',orm(.61+.07*barbs),orm(.55+.054*f-.18*shaft)),('color',tone,flight)]:
    data=np.concatenate((left,right),axis=1)
    texture=Image.fromarray(np.uint8(np.clip(data,0,1)*255+.5))
    texture.save('generated/vane-'+suffix+'.png')
    # Filtering normals as colour shortens them; restore unit vectors.
    mid=texture.resize((256,128),Image.Resampling.LANCZOS)
    if suffix=='normal':
        vectors=np.asarray(mid,dtype=float)/127.5-1
        vectors/=np.linalg.norm(vectors,axis=-1,keepdims=True)
        mid=Image.fromarray(np.uint8(vectors*127.5+128))
    mid.save('generated/vane-mid-'+suffix+'.png')
