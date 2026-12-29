import { DynamicTexture, Texture, type Scene } from "@babylonjs/core";
// The pond floor, banks and shoreline rocks share one mipmapped tile.
export function gravel(scene: Scene) {
  const tex = new Texture("./alluvium.jpg", scene);
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.uScale = tex.vScale = 5;
  return tex;
}

// Periodic waves sampled once into a tangent-space normal texture.
// Scrolling a second UV field avoids animating geometry on the CPU.
export function wind(scene: Scene) {
  const n = 256,
    t = new DynamicTexture("wind normals", n, scene, true);
  const ctx = t.getContext() as CanvasRenderingContext2D;
  const im = ctx.createImageData(n, n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n,
        b = (2 * Math.PI * j) / n;
      const phase = Math.sin(3 * a + b) * 1.8 + Math.cos(2 * b - a);
      const long = Math.sin(9 * b + 2 * a + phase);
      const cross = Math.cos(5 * a - 14 * b + Math.cos(a + b) * 1.5);
      const short = Math.sin(4 * a + 27 * b + phase * 2);
      const dx = 0.029 * long + 0.046 * cross + 0.017 * short;
      const dz = 0.105 * long - 0.067 * cross + 0.05 * short;
      im.data.set(
        [
          128 + 127 * dx,
          128 + 127 * dz,
          128 + 127 * Math.sqrt(1 - dx * dx - dz * dz),
          255,
        ],
        (i + j * n) * 4,
      );
    }
  ctx.putImageData(im, 0, 0);
  t.wrapU = t.wrapV = Texture.WRAP_ADDRESSMODE;
  t.uScale = t.vScale = 4;
  t.update(false);
  return t;
}
