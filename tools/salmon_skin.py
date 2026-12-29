"""Bake deterministic cylindrical pigment, micro-normal and roughness atlases."""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter

out = Path("generated")
out.mkdir(exist_ok=True)
for p in json.load(open("src/salmonids.json")).values():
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
    # Spots wrap around the seam and taper towards the operculum.
    mask = Image.new('L',(w,h))
    pen = ImageDraw.Draw(mask)
    for i in range(p['density']):
        t = rng.uniform(-.48,1.38)
        v = (t if rng.random()<.5 else np.pi-t)/(2*np.pi)
        cx = rng.uniform(5,.96*w)
        r = rng.uniform(1.6,4.3)*(510/p['density'])**.44
        for cy in ((1-v)%1*h, -v*h, (2-v)*h):
            pen.ellipse((cx-r,cy-r*.85,cx+r,cy+r*.85),fill=int(rng.uniform(165,255)))
    body = blend(body,p['spots'],gaussian_filter(np.asarray(mask).astype(float),.7)/255)
    rows = y*46/h
    col = (u*90+.5*(np.floor(rows)%2))%1
    margin = (col-.95*(rows%1-.5)**2)%1
    bump = gaussian_filter(margin**2,.78,mode='wrap')*np.clip((.86-u)*24,0,1)
    body += (17*bump+rng.normal(0,4,(h,w)))[...,None]
    nx = np.roll(bump,1,1)-np.roll(bump,-1,1)
    ny = np.roll(bump,-1,0)-np.roll(bump,1,0)
    norm = np.stack((nx,ny,np.full_like(nx,1.8)),axis=2)
    norm /= np.linalg.norm(norm,axis=2,keepdims=True)
    orm = np.stack((np.ones_like(nx),.26+.12*bump,.06+.07*bump),axis=2)
    for kind,bitmap,neutral in [('color',body,[255]*3),('normal',(norm+1)*127.5,[128,128,255]),('orm',orm*255,[255,80,0])]:
        # Untextured fin and eye vertices use a padded neutral swatch.
        bitmap[:,-32:]=neutral
        img=Image.fromarray(np.clip(bitmap+.5,0,255).astype('uint8'))
        img.save(out/(p['asset']+'-'+kind+'.png'))
        img.resize((256,128),Image.Resampling.LANCZOS).save(out/(p['asset']+'-mid-'+kind+'.png'))
