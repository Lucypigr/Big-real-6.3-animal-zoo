"""Validate every encoded mip and the orientation of the diffuse sky."""
from io import BytesIO
from pathlib import Path
import json
import numpy as np
from PIL import Image

data = Path('public/valley.env').read_bytes()
assert data[:8] == bytes.fromhex('86168796f6d69636')
header, payload = data[8:].split(b'\0',1)
info = json.loads(header)
assert info['version']==2 and info['width']==64
light = info['irradiance']
assert set(light)==set('x y z xx yy zz xy yz zx'.split())
assert np.isfinite(list(light.values())).all()
assert min(light['y']) > 0
assert all(c > d for c,d in zip(light['yy'],light['y']))  # positive downward irradiance per channel
offset=0
mips=info['specular']['mipmaps']
assert len(mips)==42
means=[]
for i,mip in enumerate(mips):
    assert mip['position']==offset
    image=Image.open(BytesIO(payload[offset:offset+mip['length']]))
    n=64>>(i//6)
    assert image.mode=='RGBA' and image.size==(n,n)
    rgbd=np.asarray(image)/255
    assert rgbd[:,:,3].min()>0
    means.append(np.mean(rgbd[:,:,:3]**2.2 / rgbd[:,:,3:]))
    offset+=mip['length']
assert offset==len(payload)
assert means[2]>means[3]*2
print('RGBD 42/42, bytes',len(data),'zenith/nadir',round(means[2]/means[3],3))
