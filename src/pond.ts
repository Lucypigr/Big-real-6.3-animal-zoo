import { DynamicTexture, Texture, type Scene } from "@babylonjs/core";
// Seeded river gravel with a continuous tile seam. Paint once on load.
export function gravel(scene: Scene) {
  const tex = new DynamicTexture("gravel", 512, scene, true);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  let seed = 916;
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  ctx.fillStyle = "#696c61";
  ctx.fillRect(0, 0, 512, 512);
  const colors = [
    "#929284",
    "#74796b",
    "#b2ac94",
    "#737677",
    "#545c5c",
    "#84785e",
  ];
  for (let i = 0; i < 6200; i++) {
    const x = rand() * 512,
      y = rand() * 512,
      a = rand() * Math.PI,
      r = 1 + Math.pow(rand(), 2) * 8;
    const tone = colors[Math.floor(rand() * colors.length)];
    for (const dx of [0, x < 10 ? 512 : x > 502 ? -512 : 0].slice(
      0,
      x < 10 || x > 502 ? 2 : 1,
    ))
      for (const dy of [0, y < 10 ? 512 : y > 502 ? -512 : 0].slice(
        0,
        y < 10 || y > 502 ? 2 : 1,
      )) {
        ctx.beginPath();
        ctx.ellipse(x + dx, y + dy, r, r * 0.73, a, 0, Math.PI * 2);
        ctx.fillStyle = tone;
        ctx.fill();
        ctx.strokeStyle = "#172e3066";
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(
          x + dx - r * 0.12,
          y + dy - r * 0.24,
          r * 0.53,
          r * 0.28,
          a,
          0,
          Math.PI * 2,
        );
        ctx.fillStyle = "#fbedd62a";
        ctx.fill();
      }
  }
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.uScale = tex.vScale = 4;
  tex.update();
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
