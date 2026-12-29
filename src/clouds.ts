// A seamless panorama, shared by all weather states. Value noise uses a
// separate integer hash so opening a park never advances the simulation RNG.
const smooth = (x: number) => x * x * (3 - 2 * x);
function sample(a: number, b: number) {
  let h = Math.imul(a + 491, 0x45d9f3b) ^ Math.imul(b + 119, 0x27d4eb2d);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
export function cloudCover(width: number, height: number) {
  const coverage = new Uint8ClampedArray(width * (height / 2));
  const bands = 15;
  const row = new Float32Array(width),
    knots = new Float32Array(bands * 16 + 1);
  for (let j = 0; j < height / 2; j++) {
    const t = j / (height / 2);
    const fade = smooth(Math.min(1, t * 4, (1 - t) * 7));
    // Foreshorten the cloud layers as they recede toward the horizon.
    const depth = (1.3 * t) / (1.26 - t);
    row.fill(0);
    for (let f = 1; f <= 16; f *= 2) {
      const period = bands * f,
        y = depth * 2.35 * f,
        k = Math.floor(y),
        v = smooth(y - k);
      for (let n = 0; n < period; n++)
        knots[n] = ((1 - v) * sample(n, k) + v * sample(n, k + 1)) * (0.52 / f);
      knots[period] = knots[0];
      for (let i = 0; i < width - 1; i++) {
        const x = (i * period) / (width - 1),
          a = Math.floor(x);
        row[i] += knots[a] + (knots[a + 1] - knots[a]) * smooth(x - a);
      }
    }
    row[width - 1] = row[0];
    for (let i = 0; i < width; i++) {
      const value = row[i];
      coverage[j * width + i] =
        255 * fade * smooth(Math.min(1, Math.max(0, (value - 0.39) * 3.5)));
    }
  }
  return coverage;
}
