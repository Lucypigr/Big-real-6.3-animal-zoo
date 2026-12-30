import { tileAt } from "./board.ts";
import { ease } from "./motion.ts";
import { N } from "./world.ts";
import { center, pitch } from "./terrain.ts";
type Touch = { x: number; y: number; z: number; radius: number };
type Range = { start: number; end: number; touches: Touch[] };
// The meadow packs five vertices and nine indices per leaf. Only the
// middle pair and tip flex. The first two vertices remain underground.
export function tread(rest: Float32Array, ends: number[], cells: number[]) {
  const live = rest.slice();
  const ranges = new Map<number, Range>();
  cells.forEach((p, i) =>
    ranges.set(p, {
      start: ((ends[i - 1] ?? 0) / 9) * 15,
      end: (ends[i] / 9) * 15,
      touches: [],
    }),
  );
  const active = new Set<Range>();
  const pressure = new Float32Array(rest.length / 15);
  const grid = (x: number) => Math.floor((x - center(0)) / pitch + 0.5);
  function touch(x: number, y: number, z: number, radius: number) {
    // Include neighbouring patches displaced by the curved shoreline.
    const pad = radius + 0.8;
    for (
      let j = Math.max(0, grid(z - pad));
      j <= Math.min(44, grid(z + pad));
      j++
    )
      for (
        let i = Math.max(0, grid(x - pad));
        i <= Math.min(44, grid(x + pad));
        i++
      ) {
        const range = ranges.get(tileAt(i,j));
        if (!range) continue;
        const off = y - (rest[range.start + 1] + 0.013);
        if (off < -0.17 || off > 0.32) continue;
        range.touches.push({ x, y: off, z, radius });
        active.add(range);
      }
  }
  let last: number | undefined;
  function advance(now: number, send: (a: number, b: number) => void) {
    const elapsed = last === undefined || now < last ? Infinity : now - last;
    last = now;
    const recovery = Math.exp(-elapsed / 3.5);
    let pushed = 0;
    for (const r of active) {
      let changed = false,
        moving = false;
      for (let a = r.start; a < r.end; a += 15) {
        const root = rest[a + 1] + 0.013,
          height = rest[a + 13] - root;
        let force = 0;
        for (const t of r.touches) {
          const dx = rest[a + 6] - t.x,
            dz = rest[a + 8] - t.z;
          const d = (dx * dx + dz * dz) / (t.radius * t.radius);
          if (d >= 1) continue;
          const contact = ease((height + 0.085 - t.y) / 0.115);
          force = Math.max(force, contact * ease((1 - d) * 1.38));
        }
        const index = a / 15,
          prior = pressure[index];
        const value = Math.fround(Math.max(force, prior * recovery));
        const next = value < 0.002 ? 0 : value;
        if (next) moving = true;
        if (prior === next) continue;
        changed = true;
        pressure[index] = next;
        if (!next) {
          live.set(rest.subarray(a + 6, a + 15), a + 6);
          continue;
        }
        // Preserve each blade's natural lean instead of shearing a whole clump.
        const dx = rest[a + 12] - (rest[a] + rest[a + 3]) * 0.5,
          dz = rest[a + 14] - (rest[a + 2] + rest[a + 5]) * 0.5;
        const reach =
          (height * next * 0.53) / Math.max(0.01, Math.hypot(dx, dz));
        for (let k = 6; k <= 12; k += 3) {
          const u = k === 12 ? 1 : 0.59;
          live[a + k] = rest[a + k] + u * reach * dx;
          live[a + k + 1] = root + (rest[a + k + 1] - root) * (1 - 0.88 * next);
          live[a + k + 2] = rest[a + k + 2] + u * reach * dz;
        }
      }
      if (changed) {
        send(r.start, r.end);
        pushed += (r.end - r.start) * 4;
      }
      r.touches.length = 0;
      if (!moving) active.delete(r);
    }
    return pushed;
  }
  return { live, touch, advance };
}
