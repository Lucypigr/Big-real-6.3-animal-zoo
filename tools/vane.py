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
row=v*14+1.45*np.sin(3*v)+.14*np.sin(u*4*np.pi)+.103*np.cos(18*np.pi*u+v*15)
s=u*27+.5*(np.floor(row)%2)+.09*np.sin(2*np.pi*(u*4+v*2))
x=(s%1)*2-1
q=row%1+.22*x*x+.029*np.sin(19*x+row*12)
tip=q%1
rim=np.exp(-((tip-.95)/.06)**2)
root=np.exp(-((tip-.07)/.12)**2)
streak=np.exp(-x*x*62)*(.55+.45*tip)
barbs=np.cos(2*np.pi*(8*row+2.4*abs(x)+.15*np.sin(s*7)))
grain=gaussian_filter(rng.standard_normal(u.shape),(.85,.45),mode="wrap")
value=rng.uniform(-.055,.055,(24,27))[np.int32(row)%24,np.int32(s)%27]
tone=.898+.043*rim-.089*root-.18*streak+.067*barbs+.06*grain+value
h=gaussian_filter(.22*tip+.12*rim-.09*root+.13*barbs+.06*grain+.17*streak,.68,mode="wrap")
# Preserve a neutral swatch for bare skin, beak, eyes and feet.
blank=(u<.027)&(v<.027)
tone[blank]=1
h[blank]=0
wing=u*2-1
# Diverging barbs and short splits on the lateral edges. Vary the
# spacing along the shaft and keep the rachis clear of the splits.
angle=42*v+4*v*v+np.abs(wing)*(10+4*v)+1.3*wing**2+.15*np.sin(25*v)
f=np.cos(2*np.pi*angle)
split=np.zeros_like(v)
for i in range(17):
    side=(-1)**i
    t=rng.uniform(.29,.96)
    reach=rng.uniform(.38,.87)
    delta=v-t+.205*(side*wing-1)
    split+=np.exp(-(delta/.0034)**2)*np.clip((side*wing-reach)/(1-reach),0,1)
f-=1.51*split
shaft=np.exp(-1300*wing*wing)
flight=.866+.068*f+.13*shaft+.047*grain-.093*wing**4+.059*np.sin(2*np.pi*(2.7*v+abs(wing)*.4))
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
