"""Original periodic height fields for skin normals and packed roughness.
Python 3, NumPy 2.3.5, SciPy 1.17.0, Pillow 13.0.0. No source imagery."""
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
from PIL import Image

out = Path("generated")
out.mkdir(exist_ok=True)
size = 384
y, x = np.indices((size, size)) / size

for model, seed, units in [('river', 441, 15), ('sail', 704, 23)]:
    rng = np.random.default_rng(seed)
    def noise(radius):
        a = gaussian_filter(rng.normal(size=x.shape), radius, mode='wrap')
        return a / a.std()

    gy, gx = np.indices((units, units))
    centers = np.stack(((gx + .42 * (gy % 2)), gy), axis=2).reshape(-1, 2)
    centers = (centers + rng.uniform(-.24, .24, centers.shape)) % units
    pts = (np.dstack((x, y)) * units + np.dstack((noise(4), noise(5))) * .035) % units
    distances, ids = cKDTree(centers, boxsize=units).query(pts, k=2)
    groove = distances[:, :, 1] - distances[:, :, 0]
    plates = 1 - np.exp(-groove * 9)
    grain = noise(.65)
    wrinkle = np.sin(y * np.pi * 26 + noise(22) * 2)
    height = plates + .13 * noise(3) + .05 * grain
    height += .14 * wrinkle + .22 * rng.random(len(centers))[ids[:, :, 0]]
    height = gaussian_filter(height, .65, mode='wrap')
    dx = np.roll(height, -1, 1) - np.roll(height, 1, 1)
    dy = np.roll(height, -1, 0) - np.roll(height, 1, 0)
    normal = np.dstack((-dx, dy, np.full_like(dx, 1.15 if model=='river' else 1.65)))
    normal /= np.linalg.norm(normal, axis=2, keepdims=True)
    rough = (.62 if model=='river' else .77) - .21 * plates + .035 * grain + .03 * noise(12)
    # Recessed seams and variation across plates in linear colour.
    tone=.76+.18*plates+.038*noise(7)+.03*grain+.055*wrinkle
    Image.fromarray(np.uint8(np.clip(tone,0,1)*255+.5)).save(out/(model+'-color.png'))
    packed = np.dstack((np.ones_like(rough), rough, np.zeros_like(rough)))
    for suffix, data in [('normal', normal * .5 + .5), ('orm', packed)]:
        Image.fromarray(np.clip(data*255+.5,0,255).astype('uint8')).save(out / (model+'-'+suffix+'.png'))

# Overlapping arcuate scale margins for the carp. The wrap seam is periodic.
row = np.floor(y*20)
sx = (x*16 + (row%2)*.5)%1
sy = (y*20)%1-.5
h = (sx-.33*sy*sy*4)%1
height = (.7*h+.2*np.cos(sy*3.14))**2
height = gaussian_filter(height,.85,mode="wrap")
nx = np.roll(height,1,1)-np.roll(height,-1,1)
ny = np.roll(height,-1,0)-np.roll(height,1,0)
normal = np.dstack((nx,ny,np.ones_like(h)))
normal /= np.linalg.norm(normal,axis=2,keepdims=True)
packed = np.dstack((np.ones_like(h),.29+.12*height,np.zeros_like(h)))
for suffix,data in [('normal',normal*.5+.5),('orm',packed)]:
    Image.fromarray(np.clip(data*255+.5,0,255).astype('uint8')).save(out/('koi-'+suffix+'.png'))
