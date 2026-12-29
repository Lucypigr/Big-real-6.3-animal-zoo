"""Original valley lighting, prefiltered into Babylon's RGBD .env v2.
No downloaded HDR or runtime convolution. The colour field is linear.
"""
import io
import json
from pathlib import Path
import numpy as np
from PIL import Image

def unit(v):
    return v/np.linalg.norm(v,axis=-1,keepdims=True)

def light(v):
    x,y,z=np.moveaxis(v,-1,0)
    # A broken tree line, warm openings to the west, cool open sky.
    ridge=.11+.042*np.sin(15*x+8*z)+.028*np.cos(21*z-17*x)
    gate=np.clip((y-ridge)*25+.5,0,1)[...,None]
    high=np.maximum(0,y)[...,None]
    sky=np.array([.87,1.04,1.15])*(1-.48*high)+np.array([.11,.24,.44])*high
    cloud=np.cos(x*16+z*3+1.2*np.sin(z*15))*np.sin(7*z-2*x)
    sky+=np.maximum(0,cloud)[...,None]*.44
    earth=np.array([.12,.135,.075])+np.maximum(-y,0)[...,None]*np.array([.11,.062,.046])
    sun=np.maximum(0,v@unit(np.array([-.53,1.,-.44])))[...,None]
    return earth*(1-gate)+sky*gate+(sun**60*2+sun**960*14)*np.array([1,.85,.57])

def fibonacci(n):
    t=np.arange(n)+.5
    y=2*t/n-1
    r=np.sqrt(1-y*y)
    return np.stack([r*np.sin(t*2.399963),y,r*np.cos(t*2.399963)],-1)

def diffuse():
    # Least-squares fit of the clamped cosine convolution to the nine
    # spherical polynomial terms used by Babylon PBR materials.
    a=fibonacci(192)
    b=fibonacci(4096)
    radiance=np.maximum(0,a@b.T)@light(b)*(4/len(b))
    x,y,z=a.T
    basis=np.column_stack([x,y,z,x*x,y*y,z*z,x*y,y*z,z*x])
    coeff=np.linalg.lstsq(basis,radiance,rcond=None)[0]
    return dict(zip('x y z xx yy zz xy yz zx'.split(),np.round(coeff,7).tolist()))

def face(n,k):
    v,u=(np.indices((n,n))+.5)*(2/n)-1
    f=np.ones_like(u)
    return unit(np.stack([(f,-v,-u),(-f,-v,u),(u,f,v),(u,-f,-v),(u,-v,f),(-u,-v,-f)][k],axis=-1))

def filter_ggx(d,mip):
    if not mip:return light(d)
    # Importance sample half-vectors about the reflection axis (N=V).
    count=128
    t=(np.arange(count)+.5)/count
    phi=np.arange(count)*2.39996323
    alpha=min(1.,2**(mip/.8)/64)
    cos=np.sqrt((1-t)/(1+(alpha*alpha-1)*t))
    sin=np.sqrt(1-cos*cos)
    tangent=unit(np.cross(d,np.where(abs(d[...,1:2])>.97,[1,0,0],[0,1,0])))
    bitangent=np.cross(d,tangent)
    weight=np.maximum(0,2*cos*cos-1)
    rays=d[...,None,:]*(2*cos*cos-1)[:,None]+(tangent[...,None,:]*np.cos(phi)[:,None]+bitangent[...,None,:]*np.sin(phi)[:,None])*(2*cos*sin)[:,None]
    return (light(rays)*weight[:,None]).sum(axis=-2)/weight.sum()

def encode(rgb):
    d=np.minimum(255,np.floor(255/rgb.max(axis=-1,keepdims=True)))
    rgbd=np.concatenate([255*np.power(np.clip(rgb*d/255,0,1),1/2.2),d],axis=2)
    stream=io.BytesIO()
    Image.fromarray(np.uint8(rgbd+.5)).save(stream,format='PNG')
    return stream.getvalue()

if __name__=='__main__':
    payload=bytearray()
    entries=[]
    for mip in range(7):
        for side in range(6):
            png=encode(filter_ggx(face(64>>mip,side),mip))
            entries.append(dict(length=len(png),position=len(payload)))
            payload.extend(png)
    info=dict(version=2,width=64,imageType='image/png',irradiance=diffuse(),
              specular=dict(mipmaps=entries,lodGenerationScale=.8))
    buf=bytes.fromhex("86168796f6d69636")+json.dumps(info,separators=(',',':')).encode()+b'\0'+payload
    Path('public/valley.env').write_bytes(buf)
    print(len(entries),'faces',len(buf),'bytes')
