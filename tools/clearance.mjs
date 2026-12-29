import { demo, catalog, tick, x, z } from "../src/world.ts";
import fs from "node:fs";
import { growth } from "../src/growth.ts";
// Broad phase only: projected length, not a signed distance to the skin.
function axis(w, a) {
  const to = a.path[0] ?? a.p,
    from = to === a.p ? (a.arrivalFrom ?? a.p) : a.p;
  let dx = x(to) - x(from),
    dz = z(to) - z(from);
  if (!dx && !dz) dx = -1;
  const c = catalog[a.species],
    size = growth(a, w.time).scale;
  const reach =
    (a.species === "普氏野馬"
      ? 0.99
      : c.domain === "飛行"
        ? c.length * 0.42
        : 1.38) * size;
  const on = w.land[a.p].type === "食臺",
    end = w.land[to].type === "食臺";
  const offset = reach * ((on ? 1 - a.t : 0) + (end ? a.t : 0));
  return {
    x: 3 * (x(a.p) + (x(to) - x(a.p)) * a.t) - dx * offset,
    z: 3 * (z(a.p) + (z(to) - z(a.p)) * a.t) - dz * offset,
    dx,
    dz,
    id: a.id,
    p: a.p,
    from,
    to,
    t: a.t,
    action: a.action,
    tray: on || end,
    len: c.length * size,
  };
}
const result = [];
for (const name of Object.keys(catalog)) {
  const w = demo(name),
    hits = [];
  let min = Infinity;
  for (let i = 0; i < 4000; i++) {
    tick(w);
    const bodies = w.animals.map((a) => axis(w, a));
    for (const a of bodies)
      for (const b of bodies) {
        if (a.id >= b.id) continue;
        const dx = b.x - a.x,
          dz = b.z - a.z,
          d = Math.hypot(dx, dz);
        min = Math.min(min, d);
        const extent = (k, sign) => {
          const dot = ((k.dx * dx + k.dz * dz) * sign) / d;
          const ratio = k.len > 3 ? (dot > 0 ? 0.41 : 0.59) : 0.5;
          return (
            k.len *
            (Math.abs(dot) * ratio +
              Math.sqrt(Math.max(0, 1 - dot * dot)) * 0.1)
          );
        };
        const gap = d - extent(a, 1) - extent(b, -1);
        if (gap < 0) hits.push({ time: w.time, gap, a, b });
      }
  }
  const worst = hits.sort((a, b) => a.gap - b.gap)[0];
  const row = {
    name,
    min,
    possible: hits.length,
    worst,
    open: hits.find((v) => !v.a.tray && !v.b.tray),
  };
  result.push(row);
  console.log(
    name,
    min.toFixed(2),
    hits.length,
    worst?.time,
    worst?.gap.toFixed(2),
    row.open?.time,
  );
}
if (process.env.OUT)
  fs.writeFileSync(process.env.OUT, JSON.stringify(result, null, 2));
