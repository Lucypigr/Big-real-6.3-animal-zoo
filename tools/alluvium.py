"""Generate tileable alluvial gravel at build time. No downloaded textures."""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

rng = np.random.default_rng(144)
n = 1024
shape = (n, n)


def noise(radius):
    field = gaussian_filter(rng.normal(size=shape), radius, mode="wrap")
    return field / field.std()


silt = noise(34)
grain = noise(1.1)
fine = noise(0.42)
vein = noise(7) + 0.28 * grain
sand = 104 + 10 * silt + 7 * vein + 8 * fine
rgb = sand[..., None] * [1.06, 0.99, 0.86]
height = grain * 0.23 + vein * 0.36
palette = np.array([[88, 90, 84], [141, 131, 110], [124, 125, 113],
                    [156, 150, 133], [109, 95, 80], [82, 82, 75]])
# Keep the top envelope of intersecting stones. Small loose grains collect
# between larger rocks. Sample modulo n across both edges of the texture.
for radius, count in [(24, 385), (11, 1800), (5, 6000), (2, 12000)]:
    for _ in range(count):
        x, y = rng.integers(n, size=2)
        r = radius * rng.uniform(0.57, 1.26)
        if silt[y, x] < -0.74 and rng.random() < 0.77:
            continue
        lim = int(np.ceil(r * 1.18))
        v, u = np.mgrid[-lim:lim+1, -lim:lim+1]
        index = ((y + v) % n, (x + u) % n)
        a = rng.uniform(0, np.pi)
        dx = (u * np.cos(a) - v * np.sin(a)) / r
        dy = (u * np.sin(a) + v * np.cos(a)) / (r * rng.uniform(0.48, 1))
        d = dx**2 + dy**2 + 0.11 * vein[index] + 0.08 * dx * dy
        top = r * rng.uniform(0.38, 0.75) * np.sqrt(np.maximum(0, 1-d))
        mask = (d < 1) & (top > height[index])
        tone = palette[rng.integers(len(palette))] * rng.uniform(0.89, 1.1)
        strata = np.exp(-((dy + 0.14 * vein[index]) * 9)**2)
        tint = 4 * grain[index] + 6 * fine[index] + rng.uniform(-8, 23) * strata
        rgb[index] = np.where(mask[..., None], tone + tint[..., None], rgb[index])
        height[index] = np.where(mask, top, height[index])

relief = gaussian_filter(height, 0.86, mode="wrap")
occlusion = np.maximum(0, gaussian_filter(relief, 6, mode="wrap") - relief)
dy, dx = [(np.roll(relief, 1, axis) - np.roll(relief, -1, axis)) * 0.5
          for axis in (0, 1)]
light = np.clip(1 - 0.1 * occlusion + 0.15 * dx + 0.18 * dy, 0.42, 1.27)
out = Path(__file__).resolve().parents[1] / "public" / "alluvium.jpg"
Image.fromarray(np.clip(rgb * light[..., None], 0, 255).astype("uint8")).resize(
    (512, 512), Image.Resampling.LANCZOS).save(out, quality=94, optimize=True)
