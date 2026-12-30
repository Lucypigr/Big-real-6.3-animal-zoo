"""Skate master profiles and planar dorsal atlas. Blender reads only profiles."""
import json,sys
from pathlib import Path

def profiles():
    catalog=json.loads(Path("src/skates.json").read_text())
    forms=json.loads(Path("tools/skates.json").read_text())
    if catalog["version"]!=1 or set(forms)!={e["asset"] for e in catalog["species"].values()}:
        raise ValueError("Unmatched skate master")
    out={}
    for name,entry in catalog["species"].items():
        key=entry["asset"]
        p={**forms[key],**entry}
        for field,lo,hi in [("length",.64,1.2),("span",.28,.37),("rostrum",.032,.078),
            ("eye",.09,.13),("apex",.18,.25),("disc",.45,.53),("depth",.84,1.16),("drive",.8,1.23),("thorn",11,42)]:
            if type(p[field]) not in (float,int) or not lo<=p[field]<=hi:raise ValueError(f"Invalid {key} {field}")
        if type(p["thorn"])!=int or type(p["seed"])!=int or len(p["ground"])!=3 or not all(type(k)==int and 0<k<256 for k in p["ground"]):
            raise ValueError(f"Invalid skate surface {key}")
        out[name]=p
    return out

def coat(p):
    import numpy as np
    from scipy.ndimage import gaussian_filter
    from PIL import Image
    H,W=512,1024
    dy,dx=np.indices((H,W))
    u=((dx+.5)/W-.003)/.95
    v=(.5-(dy+.5)/H)*.78
    rng=np.random.default_rng(p["seed"])
    def noise(width):
        n=gaussian_filter(rng.normal(size=u.shape),width,mode="wrap")
        return n/n.std()
    def sat(a):return np.clip(a,0,1)
    cloud,grain,pore=noise(11),noise(2.2),noise(.59)
    s=u+.0019*grain+.003*cloud
    r=v+.0017*grain+.0024*cloud
    # A different distribution of ocelli, spots and sinuous bands on each disc.
    x=s*47;y=r*47
    cx=np.floor(x).astype(int);cy=np.floor(y).astype(int)
    cells=rng.uniform(.21,.79,(48,48,3))[cx%48,cy%48]
    dist=np.hypot(x-cx-cells[:,:,0],y-cy-cells[:,:,1])
    dot=sat((.105+.13*cells[:,:,2]-dist)*18)
    pearl=sat((.126-dist)*17)
    side=np.abs(r)
    if p["asset"]=="clavata":
        light=dot*sat(1.3+cloud*.8)
        mark=sat(.71*cloud+.17*grain)+sat(2*grain-1)*.23
        mark=np.where(u>.47,sat(1.78*np.cos(122*s)),mark)
    elif p["asset"]=="brachyura":
        # Dark freckles continue all the way to the margin. Pale islands
        # interrupt the field without thinning the characteristic edge.
        patches=sat((cloud-1.08)*3)*sat((.51-s)*42)
        light=.83*patches + .22*pearl
        mark=sat(dot*1.22+.27*sat((.012-dist*.03)*80))*sat((.55-s)*44)
    elif p["asset"]=="miraletus":
        # Paired blue ocelli with dark pupils, ink rim and warm outer halo.
        ring=np.hypot((s-.217)*.95,side-.161)
        mark=.62*dot*sat((.46-s)*36)
        light=.32*pearl*sat(cloud)
    elif p["asset"]=="undulata":
        contour=np.sin(38*s+3.2*np.sin(15*r)+.49*cloud)+.69*np.cos(48*r-6*s)
        mark=sat((.18-np.abs(contour))*16)
        light=dot*sat((.73-np.abs(contour))*5)+.46*pearl
    else:
        mark=dot*sat(1.7-2*cells[:,:,2])*sat((.23-side-.91*np.abs(u-.204))*61)
        ring=np.hypot(s-.213,side-.159)
        mark+=sat((.005-np.abs(ring-.026))*250)*sat(grain+.49)
        light=.51*pearl*sat(cloud)
    ribs=.5+.5*np.cos(168*np.arctan2(side+.036,s-.19)+.21*grain)
    ridges=ribs*sat((side-.06)*8)
    bg=np.array(p["ground"])[None,None,:]+(9*cloud+5*grain+4*pore+9*ridges)[...,None]
    rgb=bg+(np.array([49,33,19])-bg)*sat(mark)[...,None]
    rgb+=(np.array([245,230,184])-rgb)*sat(light)[...,None]
    if p["asset"]=="miraletus":
        for radius,hue in [(.049,[227,175,84]),(.042,[38,27,32]),(.034,[68,151,194]),(.021,[27,49,96]),(.012,[19,28,40])]:
            rgb+=(np.array(hue)-rgb)*sat((radius-ring)*460)[...,None]
    relief=.09*pore+.065*grain+.28*ridges+.056*cloud
    normal=np.stack((np.roll(relief,1,1)-np.roll(relief,-1,1),np.roll(relief,-1,0)-np.roll(relief,1,0),np.ones_like(u)*1.84),axis=2)
    normal/=np.linalg.norm(normal,axis=2,keepdims=True)
    orm=np.stack((np.ones_like(u),.405+.08*relief+.025*cloud,np.zeros_like(u)),axis=2)
    out=Path("generated")
    out.mkdir(exist_ok=True)
    for suffix,data,pad in (("color",rgb,[255]*3),("normal",127.5*(1+normal),[128,128,255]),("orm",255*orm,[255,92,0])):
        data[:,982:]=pad
        im=Image.fromarray(np.clip(data,0,255).astype("uint8"))
        im.save(out/(p["asset"]+"-"+suffix+".png"))
        im.resize((256,128),Image.Resampling.LANCZOS).save(out/(p["asset"]+"-mid-"+suffix+".png"))
if __name__=="__main__":
    for p in profiles().values():
        if p["asset"] in sys.argv[1:]:coat(p)
