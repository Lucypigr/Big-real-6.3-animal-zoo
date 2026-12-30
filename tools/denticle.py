"""Cylindrical countershading, regional markings and placoid denticle relief."""
import sys
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image
from catsharks import profiles

def skin(p):
    H,W=512,1024
    y,x=np.indices((H,W))
    a=(1-(y+.5)/H)*2*np.pi
    u=((x+.5)/W-.003)/.95
    z=-np.cos(a)
    rng=np.random.default_rng(p["seed"])
    def clamp(v): return np.clip(v,0,1)
    def mix(v,a,b): return a+(np.asarray(b)-a)*v[...,None]
    def noise(width):
        n=gaussian_filter(rng.normal(size=(H,W)),width,mode="wrap")
        return n/n.std()
    cloud=noise(11)
    pore=noise(.77)
    shade=clamp((z+.65)*3+.13*cloud+.065*pore)
    coat=mix(clamp((z+.45)*.72),np.array(p['ground'])*1.14,np.array(p['ground'])*.92)
    if p["style"]=="band":
        # Seven lengthwise charcoal stripes, breaking up around the eyes.
        curve=a+.051*np.sin(20*u)+.019*np.sin(48*u+2*a)+.011*cloud
        curve+=.26*np.sin(2*a)*np.exp(-((u-.081)/.064)**2)
        distance=np.abs(curve-np.pi)
        wave=np.cos(10.6*distance+.095*pore)
        ink=clamp((wave-.06-.21*np.sin(14*u+5*a))*4)*clamp((2.08-distance)*18)
        ink*=clamp(1.45-u*.56)
    elif p["style"]=="chain":
        # Sinuous paired lattices crossing the dorsal midline.
        v=a-np.pi
        axial=2*np.pi*(8*u+2.5*u*u)+.22*cloud+.64*np.sin(3*v+16*u)
        wrap=3*v+.24*np.sin(28*u)+.18*cloud
        links=np.cos(axial)+.94*np.cos(wrap)+.08*pore
        ink=clamp((.32-np.abs(links))*7)*clamp((u+.006)*40)
        coat*=1-.12*clamp(np.cos(axial)*.7+.3)[...,None]
    elif p["style"]=="mottle":
        # Broad chocolate blotches interspersed with pin spots.
        ink=np.zeros_like(u)
        for cols,rows,radius,opacity in [(17,6,.335,.84),(52,17,.112,1)]:
            s=u*cols+.05*cloud
            t=rows*a/(2*np.pi)+.074*cloud
            ii,jj=np.floor(s).astype(int),np.floor(t).astype(int)
            centers=rng.uniform(.18,.82,size=(rows,cols,3))
            for dy in (-1,0,1):
                for dx in (-1,0,1):
                    c=centers[(jj+dy)%rows,(ii+dx)%cols]
                    ds,dt=s-ii-dx-c[:,:,0],t-jj-dy-c[:,:,1]
                    r=np.hypot(ds+.05*np.sin(11*dt),dt*1.14)
                    ink=np.maximum(ink,opacity*clamp((radius*(.52+c[:,:,2])-r)*24))
    else:
        # Jittered Voronoi cells in a periodic circumferential coordinate.
        small=p["style"]=="fleck"
        rows,cols=(15,43) if small else (9,25)
        t=rows*a/(2*np.pi)+.08*cloud
        s=cols*u+.06*cloud
        ii=np.floor(s).astype(int)
        jj=np.floor(t).astype(int)
        centers=rng.uniform(.19,.81,size=(rows,cols,4))
        ink=np.zeros_like(a)
        for dy in (-1,0,1):
            for dx in (-1,0,1):
                c=centers[(jj+dy)%rows,(ii+dx)%cols]
                ds=(s-ii-dx-c[:,:,0])
                dt=(t-jj-dy-c[:,:,1])
                r=np.hypot(ds+.06*np.sin(dt*9)*(.3 if small else 1),dt*.87)
                r=r/(.095+.145*c[:,:,2] if small else .22+.18*c[:,:,2])
                if small:
                    mark=clamp((1-r)*6)*clamp((c[:,:,3]-.16)*12)
                else:
                    ring=clamp((r-.32-.2*c[:,:,3])*6)
                    mark=clamp((1.1-r)*7)*np.where(c[:,:,3]>.24,ring,1)
                    mark*=clamp(1.23+.52*np.sin(6*ds+8*dt+17*c[:,:,3]))
                ink=np.maximum(ink,mark)
        saddle=clamp((np.cos(2*np.pi*9*u+.49*cloud)+.2)*.65)*clamp(z+.19)
        coat*=1-.23*saddle[...,None]
    pigment=mix(ink,coat,p["ink"])
    body=mix(shade,[229,221,195],pigment)
    # Staggered tricuspid ridges taper towards the caudal end.
    row=a*96/(2*np.pi)
    blade=(u*157+np.floor(row)*.5+.065*cloud)%1
    h=(row%1)-.5
    enamel=clamp(1-((blade-.42)/.45)**2-(h/.48)**2)
    relief=enamel*(.54+.42*np.cos(h*6*np.pi))+.045*pore
    rgb=body+(5.8*cloud+3.7*pore+4*relief)[...,None]
    nx=np.roll(relief,1,1)-np.roll(relief,-1,1)
    ny=np.roll(relief,-1,0)-np.roll(relief,1,0)
    normal=np.stack((nx,ny,np.full_like(nx,2.45)),axis=2)
    normal/=np.linalg.norm(normal,axis=2,keepdims=True)
    orm=np.stack((np.ones_like(a),.365+.104*relief+.018*cloud,np.zeros_like(a)),axis=2)
    for suffix,data,pad in (("color",rgb,[255]*3),("normal",127.5*(1+normal),[128,128,255]),("orm",255*orm,[255,92,0])):
        data[:,983:]=pad
        im=Image.fromarray(np.clip(data,0,255).astype("uint8"))
        out=Path("generated")
        out.mkdir(exist_ok=True)
        im.save(out/(p["asset"]+"-"+suffix+".png"))
        im.resize((256,128),Image.Resampling.LANCZOS).save(out/(p["asset"]+"-mid-"+suffix+".png"))
if __name__=="__main__":
    for p in profiles().values():
        if p["asset"] in sys.argv[1:]:skin(p)
