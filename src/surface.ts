import { width as sideOf, tileAt } from "./board.ts";
import { N, type World } from "./world.ts";
import { allocate } from "./finance.ts";

export const finishes = ["苔地", "赤土", "砂礫", "落葉"] as const;
export type Finish = (typeof finishes)[number];
export type Surface = Finish | `薄${Finish}`;
export function validSurface(type: string, v: unknown) {
  return (
    v === undefined ||
    ((type === "草地" || type === "林木") &&
      finishes.some((f) => v === f || v === "薄" + f))
  );
}
export function priceOf(v?: Surface) {
  return !v ? 2 : v.startsWith("薄") ? 6 : 10;
}
// Both callers preflight the whole quote on a copy before committing.
export function coat(w: World, p: number, v?: Surface) {
  const c = w.land[p];
  if (c.surface === v) return;
  const cost = priceOf(v);
  if (v) c.surface = v;
  else delete c.surface;
  w.cash -= cost;
  w.spent += cost;
  allocate(w, "construction", cost, p);
}

const pigment: Record<Finish, number[]> = {
  苔地: [95, 166, 78],
  赤土: [230, 136, 86],
  砂礫: [255, 204, 174],
  落葉: [224, 160, 78],
};
function noise(x: number, y: number) {
  let h = Math.imul(x, 0x7feb352d) ^ Math.imul(y, 0x846ca68b);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const ease = (v: number) => (v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v));
function patch(u: number, v: number) {
  const x = Math.floor(u),
    y = Math.floor(v),
    a = ease(u - x),
    b = ease(v - y);
  return (
    (1 - b) * ((1 - a) * noise(x, y) + a * noise(x + 1, y)) +
    b * ((1 - a) * noise(x, y + 1) + a * noise(x + 1, y + 1))
  );
}
// Bake irregular, overlapping edges into the existing UV2 atlas. Retain
// the scan and normal map on UV1 and composite canopy shadows afterwards.
export function bakeSurface(
  land: World["land"],
  size: number,
  out: Uint8ClampedArray,
) {
  const N=sideOf(land);const cells = land.map((c) => {
    if (!c.surface) return;
    const kind = c.surface.slice(-2) as Finish;
    return {
      kind,
      rgb: pigment[kind],
      amount: c.surface === kind ? 0.94 : 0.52,
    };
  });
  for (let j = 0, k = 0; j < size; j++)
    for (let i = 0; i < size; i++, k += 4) {
      const u = ((i + 0.5) * N) / size,
        v = ((j + 0.5) * N) / size;
      const x = Math.floor(u),
        y = Math.floor(v);
      if (!cells[tileAt(x,y)]) continue;
      const grain = noise(i, j);
      const fleck = noise(i >> 1, j >> 1);
      const clump = patch(i / 9, j / 9) - 0.5;
      const soil = patch(i / 26, j / 26) - 0.5;
      const ripple = patch(i / 4, j / 4) - 0.5;
      const drift = 0.13 * clump + 0.11 * ripple + 0.09 * (grain - 0.5);
      const du = u - x - 0.5 + drift,
        dv = v - y - 0.5 - drift;
      const wx = ease((Math.abs(du) - 0.18) / 0.64);
      const wy = ease((Math.abs(dv) - 0.18) / 0.64);
      let r = 0,
        g = 0,
        b = 0,
        alpha = 0,
        coverage = 0;
      for (let t = 0; t < 4; t++) {
        const col = x + (t & 1 ? Math.sign(du) : 0),
          row = y + (t & 2 ? Math.sign(dv) : 0);
        if (col < 0 || col >= N || row < 0 || row >= N) continue;
        const f = cells[tileAt(col,row)];
        if (!f) continue;
        const w = (t & 1 ? wx : 1 - wx) * (t & 2 ? wy : 1 - wy) * f.amount;
        const tone =
          f.kind === "砂礫"
            ? 0.6 + 0.62 * grain + 0.14 * fleck
            : f.kind === "落葉"
              ? 0.56 + 0.6 * fleck + 0.3 * grain + 0.24 * clump
              : f.kind === "苔地"
                ? 0.78 +
                  0.25 * grain +
                  0.42 * clump +
                  0.29 * ripple +
                  0.23 * soil
                : 0.8 +
                  0.18 * fleck +
                  0.12 * grain +
                  0.29 * soil +
                  0.19 * clump;
        coverage += w / f.amount;
        alpha += w;
        r += f.rgb[0] * tone * w;
        g += f.rgb[1] * tone * w;
        b += f.rgb[2] * tone * w;
      }
      out[k] = r / alpha;
      out[k + 1] = g / alpha;
      out[k + 2] = b / alpha;
      out[k + 3] = alpha * 255 * ease((coverage - 0.45) / 0.48);
    }
}
export function surfaceLayer(size: number) {
  let signature = "",
    canvas: HTMLCanvasElement | undefined;
  return (c: CanvasRenderingContext2D, land: World["land"]) => {
    if (!land.some((t) => t.surface)) return;
    const key = land.map((t) => t.surface).join("/");
    if (!canvas || key !== signature) {
      canvas ??= document.createElement("canvas");
      canvas.width = canvas.height = size;
      const ctx = canvas.getContext("2d")!,
        im = ctx.createImageData(size, size);
      bakeSurface(land, size, im.data);
      ctx.putImageData(im, 0, 0);
      signature = key;
    }
    c.save();
    c.resetTransform();
    c.drawImage(canvas, 0, 0);
    c.restore();
  };
}
