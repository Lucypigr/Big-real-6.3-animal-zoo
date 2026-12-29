import { DynamicTexture, Texture, type Scene } from "@babylonjs/core";

// One tileable value-noise texture shared between the bark and margin batches.
export function grain(scene: Scene) {
  const size = 256,
    t = new DynamicTexture("mineral grain", size, scene, true),
    c = t.getContext() as CanvasRenderingContext2D;
  const im = c.createImageData(size, size),
    field = new Float32Array(size * size);
  let seed = 421;
  for (let n = 4; n <= size; n *= 2) {
    const values = Float32Array.from(
      { length: n * n },
      () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296 -
        0.5,
    );
    const read = (x: number, y: number) => values[(x % n) + (y % n) * n];
    for (let i = 0; i < field.length; i++) {
      const x = ((i % size) * n) / size,
        y = (Math.floor(i / size) * n) / size,
        a = x | 0,
        b = y | 0,
        s = x - a,
        v = y - b;
      field[i] +=
        ((read(a, b) * (1 - s) + read(a + 1, b) * s) * (1 - v) +
          (read(a, b + 1) * (1 - s) + read(a + 1, b + 1) * s) * v) *
        (n < 32 ? 0.64 : 1);
    }
  }
  field.forEach((f, i) => {
    const line = Math.abs(
      Math.sin((8 * Math.PI * (i % size)) / size + 0.75 * f),
    );
    const k = 212 + f * 43 - (line < 0.085 ? 44 : 0);
    im.data.set([k, k + 1, k - 2, 255], 4 * i);
  });
  c.putImageData(im, 0, 0);
  t.wrapU = t.wrapV = Texture.WRAP_ADDRESSMODE;
  t.update(false);
  return t;
}
export function grainUV(positions: number[]) {
  const uvs = [];
  for (let i = 0; i < positions.length; i += 3) {
    const [a, h, b] = [positions[i], positions[i + 1], positions[i + 2]];
    uvs.push(a * 0.73 + b * 0.42, b * 0.56 - h * 1.45 - a * 0.35);
  }
  return uvs;
}
