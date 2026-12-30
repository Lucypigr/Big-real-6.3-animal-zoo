"""Bake deterministic cylindrical pigment, micro-normal and roughness atlases."""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter

out = Path("generated")
out.mkdir(exist_ok=True)
def save(asset,body,norm,orm,face=None):
    # Work in the same cylindrical bind coordinates as koi.py. Keep the
    # crease, silvery leading edge and pigment continuous across the UV seam.
    carp=asset=='koi'
    h,w=body.shape[:2]
    row,col=np.indices((h,w))
    theta=np.arcsin(np.sin((1-row/h)*2*np.pi))
    axial=(col/w-.004)/1.44-.307
    arc=axial-.195-.033*(1-np.cos(1.9*theta))
    if face:
        arc=axial-face["gill"]-face["sweep"]*(1-np.cos(1.9*theta))-face["tilt"]*np.sin(theta)
    fade=np.clip((1.2-np.abs(theta))*5,0,1)
    fold=fade*np.exp(-(arc/.0024)**2)
    rim=fade*np.exp(-((arc-.004)/.0032)**2)
    plate=fade*np.exp(-((arc-.02)/.019)**2)
    body*=1+(-.58*fold+.08*rim)[...,None]
    body+=plate[...,None]*([8,2,1] if carp else [25,8,12])
    relief=-1.4*fold+.76*rim+.54*plate
    if not carp:
        # Salmonid maxilla narrows at the rear hinge. The surface
        # stretches with the jaw instead of exposing a pair of rods.
        # Secondary preopercular margin and radiating, reflective cheek lamellae.
        pre=arc-.032-.012*np.sin(2*theta)
        crescent=fade*np.exp(-(pre/.0021)**2)
        cheek=fade*np.exp(-((arc-.018)/.021)**2)
        rays=cheek*np.cos(51*theta+155*arc)
        body+=rays[...,None]*[4,6,7]-crescent[...,None]*[18,19,17]
        body+=cheek[...,None]*np.sin(theta*5)[...,None]*[-6,7,14]
        relief+=.096*rays-.29*crescent
        t=np.clip((.353-axial)/(.353-face["gape"]),0,1)
        mask=np.clip((axial-face["gape"])*160,0,1)
        d=theta+.21*t+.025
        seam=mask*np.exp(-(d/(.065+.05*(1-t)))**2)
        lip=mask*np.exp(-((d-.112)/.084)**2)
        body*=1-.84*seam[...,None]
        body+=lip[...,None]*[55,30,11]
        relief+=.56*lip-1.32*seam
    norm[:,:,0]+=.36*(np.roll(relief,1,1)-np.roll(relief,-1,1))
    norm[:,:,1]+=.36*(np.roll(relief,-1,0)-np.roll(relief,1,0))
    norm/=np.linalg.norm(norm,axis=2,keepdims=True)
    orm[:,:,1]=np.clip(orm[:,:,1]+.14*fold-.07*plate,.16,.7)
    for kind,bitmap,neutral in [('color',body,[255]*3),('normal',(norm+1)*127.5,[128,128,255]),('orm',orm*255,[255,80,0])]:
        # Untextured fin and eye vertices use a padded neutral swatch.
        bitmap[:,-32:]=neutral
        img=Image.fromarray(np.clip(bitmap+.5,0,255).astype('uint8'))
        img.save(out/(asset+'-'+kind+'.png'))
        img.resize((256,128),Image.Resampling.LANCZOS).save(out/(asset+'-mid-'+kind+'.png'))

from percids import profiles,bars
from cyprinids import profiles as carp_profiles
for p in [*carp_profiles().values(),*json.load(open("src/salmonids.json")).values(),*profiles().values()]:
    if len(sys.argv)>1 and p["asset"] not in sys.argv[1:]:continue
    rng = np.random.default_rng(p["seed"])
    h,w = 512,1024
    y,x = np.indices((h,w))
    u = x/w
    a = (1 - y/h)*np.pi*2
    z = np.sin(a)
    def blend(c,d,t):
        m = np.clip(t,0,1)[...,None]
        return (1-m)*np.array(c) + m*np.array(d)
    body = blend(p['flank'],p['back'],(z+.06)*1.25)
    body = blend(body,p['belly'],(-z-.14)*1.43)
    line = z+.07+.043*np.sin(8*u)
    body = blend(body,p['stripe'],.79*np.exp(-(line/.22)**2))
    if "split" in p:
        ink=bars((u-.004)/1.44-.307,z,p,np.sin,np.cos,lambda v:np.clip(v,0,1))
        body=blend(body,p["spots"],.76*ink)
    grayling="sail" in p
    if grayling:
        body=blend(body,p["flank"],.62*np.exp(-(line/.21)**2))
        body=blend(body,p["stripe"],.87*np.exp(-((line+.39)/.105)**2))
        body+=np.clip((.74-u)*16,0,1)[...,None]*np.cos(32*np.arcsin(z)+1.7*np.sin(u*5))[...,None]*[10,12,14]
    if "carp" in p:
        # Stagger overlapping cycloid scales. An even row count joins the UV seam.
        c=p["carp"]
        row=y*c["rows"]/h
        phase=(u*c["scales"]/.75+.5*(np.floor(row)%2)-1.28*(row%1-.5)**2)%1
        coverage=np.clip((.76-u)*22,0,1)*np.clip(u*22,0,1)
        bump=gaussian_filter(phase**3,.9,mode="wrap")*coverage
        glint=19*np.exp(-((line-.18)/.28)**2)-15*np.exp(-(line/.021)**2)
        body+=(coverage*glint-c["rim"]*bump+rng.normal(0,2,(h,w)))[...,None]
        nx=np.roll(bump,1,1)-np.roll(bump,-1,1)
        ny=np.roll(bump,-1,0)-np.roll(bump,1,0)
        norm=np.stack((nx,ny,np.full_like(nx,1.65)),axis=2)
        norm/=np.linalg.norm(norm,axis=2,keepdims=True)
        orm=np.stack((np.ones_like(nx),.28+.14*bump,.047+.083*bump),axis=2)
        save(p["asset"],body,norm,orm,p["cranium"])
        continue
    # Spots wrap around the seam and taper towards the operculum.
    mask = Image.new('L',(w,h))
    pen = ImageDraw.Draw(mask)
    for i in range(p['density']):
        t = rng.uniform(-.48,1.38)
        v = (t if rng.random()<.5 else np.pi-t)/(2*np.pi)
        cx = rng.uniform(5,.96*w)
        r = rng.uniform(1.6,4.3)*(510/p['density'])**.44
        if grayling:
            cx=rng.uniform(.43,.77)*w
            r=rng.uniform(2.6,5.6)
        for cy in ((1-v)%1*h, -v*h, (2-v)*h):
            pen.ellipse((cx-r,cy-r*.85,cx+r,cy+r*.85),fill=int(rng.uniform(165,255)))
    body = blend(body,p['spots'],gaussian_filter(np.asarray(mask).astype(float),.7)/255)
    rows = y*46/h
    col = (u*90+.5*(np.floor(rows)%2))%1
    margin = (col-.95*(rows%1-.5)**2)%1
    bump = gaussian_filter(margin**2,.78,mode='wrap')*np.clip((.86-u)*24,0,1)
    # Light glances off the flanks, darkens along the lateral line and
    # falls off towards the scaleless operculum.
    gleam=14*np.exp(-((line-.18)/.23)**2)-21*np.exp(-((line-.03)/.014)**2)
    body += (17*bump+gleam*np.clip((.78-u)*40,0,1)+rng.normal(0,2,(h,w)))[...,None]
    nx = np.roll(bump,1,1)-np.roll(bump,-1,1)
    ny = np.roll(bump,-1,0)-np.roll(bump,1,0)
    norm = np.stack((nx,ny,np.full_like(nx,1.8)),axis=2)
    norm /= np.linalg.norm(norm,axis=2,keepdims=True)
    orm = np.stack((np.ones_like(nx),.26+.12*bump,.06+.07*bump),axis=2)
    save(p['asset'],body,norm,orm,p["cranium"])

# Kohaku pigment is evaluated in continuous body coordinates. The low-detail
# fallback uses the same four saddles in koi.py without sampling a texture.
if len(sys.argv)==1 or 'koi' in sys.argv[1:]:
    h,w=512,1024
    y,x=np.indices((h,w))
    u=x/w
    angle=(1-y/h)*np.pi*2
    side,z=np.cos(angle),np.sin(angle)
    s=(u-.004)/1.44-.307
    margin=np.minimum.reduce([((s-c+.012*np.sin(13*side+c)+.009*np.cos(s*83))/r)**2+
        ((side-v)/span)**2 for c,r,v,span in
        [(.259,.061,-.11,.94),(.112,.09,.21,1.28),(-.038,.061,-.25,1.21),(-.147,.044,.06,.94)]])
    rows=(1-y/h)*24
    col=(s*51+.5*(np.floor(rows)%2))%1
    lip=(col-1.12*(rows%1-.5)**2)%1
    scales=np.clip((.212-s)*28,0,1)*np.clip((s+.309)*23,0,1)
    bump=gaussian_filter(lip**2,.94,mode='wrap')*scales
    red=((margin<1+.12*bump)&(z>-.16+.11*np.sin(66*s+3*side)))|((s>.026)&(s<.08)&(side>.62)&(z>-.29))
    mask=gaussian_filter(red.astype(float),1.65,mode=('wrap','nearest'))[...,None]
    body=(1-mask)*[240,231,211]+mask*[220,67,30]
    illumination=.91+.065*z+.09*bump+.035*np.cos(s*56+3*side)
    body=body*illumination[...,None]
    nx=np.roll(bump,1,1)-np.roll(bump,-1,1)
    ny=np.roll(bump,-1,0)-np.roll(bump,1,0)
    norm=np.stack((nx,ny,np.full_like(nx,1.48)),axis=2)
    norm/=np.linalg.norm(norm,axis=2,keepdims=True)
    orm=np.stack((np.ones_like(nx),.29+.12*bump,np.zeros_like(nx)),axis=2)
    save('koi',body,norm,orm)
