import {entryTicks} from "./shelter.ts";
import { shiftTile as moveBy } from "./board.ts";
import { N, near, x, z, publicWay, type World } from "./world.ts";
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
  const turn = w.land[p].house?.turn;
  if (turn) {
    const left = moveBy(p,[-1,0,1,0][turn],[0,1,0,-1][turn]);
    return near(p, w).includes(left) && publicWay(w.land[left].type) ? -1 : 1;
  }
  return x(p) > 0 && publicWay(w.land[moveBy(p,-1,0)].type) ? -1 : 1;
}
// Keep pedestrian bins centred on the queue as it moves off the road.
function bayAnchor(w:World,g:Guest){
  if(g.entryStep){
    const q=w.shelters?.sites[g.p]?.lot;
    if(q!==undefined){
      const slot=w.guests.filter(a=>a.refuge===g.p).findIndex(a=>a.id===g.id);
      return {dx:x(q)-x(g.p),dz:z(q)-z(g.p),d:pitch*g.entryStep/entryTicks,slot:slot<0?1.5:slot};
    }
  }
  const boat=w.boat?.line;
  if(boat?.pavilion!==undefined && boat.stop===g.p){
    const slot=boat.queue.findIndex(r=>r.id===g.id);
    if(slot>=0){
      const q=boat.pavilion;
      const d=Math.min(slot<4?2.22:3.08,.22*(1+w.time-boat.queue[slot].since));
      return {dx:x(q)-x(g.p),dz:z(q)-z(g.p),d,slot:slot<4?slot:7-slot};
    }
  }
  const q=w.land[g.p]?.rear,l=w.transport?.line;
  if(q===undefined||!l||w.land[g.p].type!=="步道")return;
  const i=l.stops?.indexOf(g.p)??(g.p===l.track[0]?0:1);
  const slot=l.queue[i]?.findIndex(r=>r.id===g.id);
  const rider=l.queue[i]?.[slot];
  if(!rider)return;
  const dx=x(q)-x(g.p),dz=z(q)-z(g.p);
  const d=Math.min(2.42,.22*(1+w.time-rider.since));
  return {dx,dz,d,slot};
}
function aim(w: World, g: Guest) {
  const p = g.p,
    q = g.path[0] ?? p;
  const dx = x(q) - x(p),
    dz = z(q) - z(p);
  let ax = center(x(p)) + dx * pitch * g.t,
    az = center(z(p)) + dz * pitch * g.t;
  const cell = w.land[p],
    k = cell.queue.indexOf(g.id);
  let u = 0.53 * dz,
    v = -0.53 * dx;
  if (k >= 0) {
    // Fold the second row back: advancing a place never crosses the line.
    u = (k < 3 ? k - 1 : 4 - k) * 0.65;
    v = ((cell.type === "茶屋" || cell.type === "禮品店") ? -0.32 : 0.45) - Math.floor(k / 3) * 0.68;
  } else if (g.path.length > 1 && g.t > 0.55) {
    const next = g.path[1],
      f = (g.t - 0.55) / 0.45;
    u += (0.53 * (z(next) - z(q)) - u) * f;
    v += (-0.53 * (x(next) - x(q)) - v) * f;
  }
  // The tea counter faces -Z. Send departing guests around the line,
  // leaving the strip beside the counter free for the next customer.
  if (cell.type === "驛站" && k >= 0) {
    u = k ? 0.7 - (k - 1) * 0.7 : 0.58;
    v = k ? -0.74 : 0.77;
    const amenity=w.amenities?.sites[p];
    if(amenity){
      u=k?(k-2)*.53:amenity.kind==="公廁"?-.48:0;
      v=k?-.88:-.15;
    }
  }
  if ((cell.type === "茶屋" || cell.type === "禮品店") && dx && !cell.house) v = -0.97;
  if ((w.land[q].type === "茶屋" || w.land[q].type === "禮品店") && dx && !w.land[q].house) v = -0.25;
  const house = cell.house ?? w.land[q].house;
  if (house) {
    const c = [1, 0, -1, 0][house.turn],
      s = [0, 1, 0, -1][house.turn];
    const sideways = dx * c - dz * s;
    const along = k >= 0 ? (cell.type === "驛站" ? u : -u * teaSide(w, p)) : 0.47 * (dx * s + dz * c);
    const depth = k >= 0 ? v : sideways && cell.house ? -0.97 : -0.25;
    u = c * along + s * depth;
    v = c * depth - s * along;
  } else if ((cell.type === "茶屋" || cell.type === "禮品店")) {
    v = Math.min(v, -0.25); // Put the head of the line next to the open side of the counter.
    if (k >= 0) u *= -teaSide(w, p);
  }
  if(cell.front!==undefined){
    const fx=x(cell.front)-x(p),fz=z(cell.front)-z(p);
    const row=k<0?.86:.53+Math.floor(k/3)*.59;
    const lane=k<0?.87:(k<3?k-1:4-k)*.58;
    u=(row*fx-lane*fz)*(1-g.t);v=(row*fz+lane*fx)*(1-g.t);
  }else if(w.land[q].front===p){u=-dx*.7*g.t;v=-dz*.7*g.t}
  const line = w.transport?.line;
  if (line?.track.includes(p)) {
    const index=line.track.indexOf(p);
    const station=line.stops?line.stops.indexOf(p):index===0?0:1;
    const waiting = line.queue[station]?.findIndex((r) => r.id === g.id)??-1;
    const start=line.track[index+1]===undefined?line.track[index-1]:p,end=line.track[index+1]??p;
    const delta=x(end)-x(start)||N*(z(end)-z(start));
    const sign= Math.sign(delta);
    const offset = waiting < 0 ? (cell.rear===undefined && line.queue[station]?.length ? -.73:.76) : .98;
    if (Math.abs(delta) === 1) {
      v = -offset*sign;
      if (waiting >= 0) u = (waiting - 1.5) * 0.6;
    } else {
      u = offset*sign;
      if (waiting >= 0) v = (waiting - 1.5) * 0.6;
    }
  }
  const lift=w.cable?.line;
  if(lift?.stops.includes(p)){
    const n=lift.queue[lift.stops[0]===p?0:1].findIndex(a=>a.id===g.id);
    if(n>=0){u=.98-.63*Math.floor(n/3);v=(n%3-1)*.65}
  }
  const ferry=w.boat?.line;
  const lineUp=ferry?.queue.some(r=>r.id===g.id)?ferry:w.balloon?.line;
  if(lineUp?.stop===p){
    const n=lineUp.queue.findIndex(q=>q.id===g.id);
    if(n>=0){
      const dx=x(lineUp.site)-x(p),dz=z(lineUp.site)-z(p),side=(n%3-1)*.56,front=n<3?.82:.22;
      u=front*dx+side*dz;v=front*dz-side*dx;
    }
  }
  const bay=!g.entryStep&&cell.rear===undefined&&ferry?.stop!==p?undefined:bayAnchor(w,g);
  if(bay){
    const i=bay.slot;
    ax+=bay.dx*bay.d;
    az+=bay.dz*bay.d;
    u=-bay.dz*(i-1.5)*.62;
    v=bay.dx*(i-1.5)*.62;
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
  // Avoid hypot for short or axial corrections. Keep the original rounding
  // near the boundary and for diagonal steps which need normalising.
  const step =
    dx * dx + dz * dz < 0.09609
      ? 0
      : dz === 0
        ? Math.abs(dx)
        : dx === 0
          ? Math.abs(dz)
          : Math.hypot(dx, dz);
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
  const lift=w.cable?.line;
  const bus=w.transport?.line?.onboard;
  const balloon=w.balloon?.line?.riders;
  const boat=w.boat?.line?.riders;
  const seats=lift||boat?.length||balloon?.length?[...(boat??[]),...(lift?.riders.flat()??[]),...(balloon??[]),...(bus??[])]:bus;
  const walkers = seats?.length
    ? w.guests.filter((g) => {
        if (!seats.includes(g.id)) return true;
        const { ax, az, px, pz } = aim(w, g);
        g.walk = { x: ax, z: az, px, pz, metres: g.walk?.metres ?? 0 };
        return false;
      })
    : w.guests;
  const agents = walkers.map((g) => aim(w, g));
  // Each anchor can deviate by at most 1.05 m. Neighbours farther
  // than one 3 m bin apart cannot make contact even during correction.
  const bins = new Map<number, Agent[]>();
  // Each run captures the bucket length BEFORE this arrival. Later
  // insertions share the array but never become earlier neighbours. This
  // preserves the exact pair order of all five solver iterations without
  // materialising n*(n-1) references at a packed entrance.
  const runs: { a: Agent; nearby: Agent[]; end: number }[] = [];
  for (const a of agents) {
    confine(a);
    const key = Math.floor(a.ax / pitch) + 64 * Math.floor(a.az / pitch);
    for (let row = -64; row <= 64; row += 64)
      for (let col = -1; col <= 1; col++) {
        const nearby = bins.get(key + row + col);
        if (nearby) runs.push({ a, nearby, end: nearby.length });
      }
    const bucket = bins.get(key);
    if (bucket) bucket.push(a);
    else bins.set(key, [a]);
  }
  // After confine, anchors separated by 2.73 m cannot touch, so the old
  // anchor-distance filter is redundant. Use the exact contact test.
  for (let pass = 0; pass < 5; pass++)
    for (const { a, nearby, end } of runs)
      for (let i = 0; i < end; i++) separate(a, nearby[i]);
  for (const { g, x, z, px, pz } of agents)
    g.walk = {
      x,
      z,
      px,
      pz,
      metres: (g.walk?.metres ?? 0) + Math.hypot(x - px, z - pz),
    };
}

export function validWalk(g: Guest,w?:World) {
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
  const b=w&&bayAnchor(w,g);
  return (
    Math.abs(a.x - (b?b.dx*b.d:0) - center(x(g.p)) - (x(q) - x(g.p)) * pitch * g.t) <= 1.04 &&
    Math.abs(a.z - (b?b.dz*b.d:0) - center(z(g.p)) - (z(q) - z(g.p)) * pitch * g.t) <= 1.06 &&
    Math.hypot(a.x - a.px, a.z - a.pz) < 4
  );
}
