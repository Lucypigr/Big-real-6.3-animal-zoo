import { x, z, publicWay, type World } from "./world.ts";
import { center, pitch } from "./terrain.ts";

type Guest = World["guests"][number];
// Sub-cell footwork is sampled at the simulation rate. It never grants a
// ticket, service or arrival. A guest in an older save starts on their lane.
export type Walk = {
  x: number;
  z: number;
  px: number;
  pz: number;
  metres: number;
};
const clamp = (n: number, r: number) => Math.min(r, Math.max(-r, n));
export function teaSide(w: World, p: number) {
  return x(p) > 0 && publicWay(w.land[p - 1].type) ? -1 : 1;
}
function aim(w: World, g: Guest) {
  const p = g.p,
    q = g.path[0] ?? p;
  const dx = x(q) - x(p),
    dz = z(q) - z(p);
  const ax = center(x(p)) + dx * pitch * g.t,
    az = center(z(p)) + dz * pitch * g.t;
  const cell = w.land[p],
    k = cell.queue.indexOf(g.id);
  let u = 0.53 * dz,
    v = -0.53 * dx;
  if (k >= 0) {
    // Fold the second row back: advancing a place never crosses the line.
    u = (k < 3 ? k - 1 : 4 - k) * 0.65;
    v = (cell.type === "茶屋" ? -0.32 : 0.45) - Math.floor(k / 3) * 0.68;
  } else if (g.path.length > 1 && g.t > 0.55) {
    const next = g.path[1],
      f = (g.t - 0.55) / 0.45;
    u += (0.53 * (z(next) - z(q)) - u) * f;
    v += (-0.53 * (x(next) - x(q)) - v) * f;
  }
  // The tea counter faces -Z. Send departing guests around the line,
  // leaving the strip beside the counter free for the next customer.
  if (cell.type === "茶屋" && dx) v = -0.97;
  if (w.land[q].type === "茶屋" && dx) v = -0.25;
  if (cell.type === "茶屋") {
    v = Math.min(v, -0.25); // Put the head of the line next to the open side of the counter.
    if (k >= 0) u *= -teaSide(w, p);
  }
  const line = w.transport?.line;
  if (line?.track.includes(p)) {
    const waiting = line.queue[p === line.track[0] ? 0 : 1].findIndex(r => r.id === g.id);
    const offset = waiting < 0 ? 0.76 : 0.98;
    if (line.track[1] - line.track[0] === 1) {
      v = -offset;
      if (waiting >= 0) u = (waiting - 1.5) * 0.6;
    } else {
      u = offset;
      if (waiting >= 0) v = (waiting - 1.5) * 0.6;
    }
  }
  const sx = ax + u,
    sz = az + v;
  const old = g.walk;
  const px = old?.x ?? sx,
    pz = old?.z ?? sz;
  const ratio = Math.min(1, 0.255 / (Math.hypot(sx - px, sz - pz) || 1));
  return {
    g,
    ax,
    az,
    px,
    pz,
    x: px + (sx - px) * ratio,
    z: pz + (sz - pz) * ratio,
    weight: k < 0 ? 1 : 0.24,
  };
}
export function initialWalk(w: World, g: Guest): Walk {
  const { x, z } = aim(w, g);
  return { x, z, px: x, pz: z, metres: 0 };
}
type Agent = ReturnType<typeof aim>;
function confine(a: Agent) {
  const dx = a.x - a.px,
    dz = a.z - a.pz;
  const step = Math.hypot(dx, dz);
  if (step > 0.31) {
    a.x = a.px + (dx * 0.31) / step;
    a.z = a.pz + (dz * 0.31) / step;
  }
  a.x = a.ax + clamp(a.x - a.ax, 1.03);
  a.z = a.az + clamp(a.z - a.az, 1.05);
}
function separate(a: Agent, b: Agent) {
  let dx = a.x - b.x,
    dz = a.z - b.z;
  const d2 = dx * dx + dz * dz;
  if (d2 >= 0.62 * 0.62) return;
  const d = Math.sqrt(d2);
  if (d < 1e-7) {
    dx = a.g.id > b.g.id ? 1 : -1;
    dz = 0;
  } else {
    dx /= d;
    dz /= d;
  }
  const correction = (0.62 - d) / (a.weight + b.weight);
  a.x += dx * correction * a.weight;
  a.z += dz * correction * a.weight;
  b.x -= dx * correction * b.weight;
  b.z -= dz * correction * b.weight;
  confine(a);
  confine(b);
}
export function crowdStep(w: World) {
  if (!w.guests.length) return;
  const seats = w.transport?.line?.onboard;
  const walkers = seats?.length ? w.guests.filter(g => {
    if (!seats.includes(g.id)) return true;
    const {ax,az,px,pz} = aim(w,g);
    g.walk = {x:ax,z:az,px,pz,metres:g.walk?.metres ?? 0};
    return false;
  }) : w.guests;
  const agents = walkers.map((g) => aim(w, g));
  // Each anchor can deviate by at most 1.05 m. Neighbours farther
  // than one 3 m bin apart cannot make contact even during correction.
  const bins = new Map<number, Agent[]>();
  const pairs: Agent[] = [];
  for (const a of agents) {
    confine(a);
    const key = Math.floor(a.ax / pitch) + 64 * Math.floor(a.az / pitch);
    for (let row = -64; row <= 64; row += 64)
      for (let col = -1; col <= 1; col++) {
        const nearby = bins.get(key + row + col);
        if (nearby)
          for (const b of nearby)
            if (Math.abs(a.ax - b.ax) < 2.73 && Math.abs(a.az - b.az) < 2.73)
              pairs.push(a, b);
      }
    const bucket = bins.get(key);
    if (bucket) bucket.push(a);
    else bins.set(key, [a]);
  }
  for (let pass = 0; pass < 5; pass++)
    for (let i = 0; i < pairs.length; i += 2) separate(pairs[i], pairs[i + 1]);
  for (const { g, x, z, px, pz } of agents)
    g.walk = {
      x,
      z,
      px,
      pz,
      metres: (g.walk?.metres ?? 0) + Math.hypot(x - px, z - pz),
    };
}

export function validWalk(g: Guest) {
  const a = g.walk;
  if (a === undefined) return true;
  if (
    !a ||
    ![a.x, a.z, a.px, a.pz, a.metres].every(Number.isFinite) ||
    a.metres < 0 ||
    a.metres > 1e9
  )
    return false;
  const q = g.path[0] ?? g.p;
  return (
    Math.abs(a.x - center(x(g.p)) - (x(q) - x(g.p)) * pitch * g.t) <= 1.04 &&
    Math.abs(a.z - center(z(g.p)) - (z(q) - z(g.p)) * pitch * g.t) <= 1.06 &&
    Math.hypot(a.x - a.px, a.z - a.pz) < 4
  );
}
