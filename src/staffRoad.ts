import {
  gate,
  links,
  publicWay,
  route,
  x,
  z,
  type Tile,
  type World,
} from "./world.ts";

// Front-of-house crews share the public network but may bypass its detours.
// Keepers and vets also have their existing habitat privileges.
export const crewWay = (t: Tile) => t === "員工道" || publicWay(t);
export function crewRoute(
  w: World,
  from: number,
  match: (p: number) => boolean,
) {
  return route(w, from, true, match, crewWay);
}
export function crewExit(w: World) {
  for (const k of [w.amenities?.vendor?.staff, w.docent?.staff, w.cleaning?.staff, w.personnel?.staff, w.personnel?.partner?.staff, w.watch?.officer]) {
    if (k && k.p !== gate && !crewRoute(w, k.p, (n) => n === gate))
      return false;
  }
  return true;
}
export function crewBenefit(w: World) {
  let sites = 0,
    total = 0,
    exclusive = 0;
  for (const [i, c] of w.land.entries()) {
    if (!["禮品店", "茶屋", "驛站", "觀景臺"].includes(c.type)) continue;
    const staff = crewRoute(w, gate, (n) => n === i);
    if (!staff) continue;
    const visitors = route(w, gate, false, (n) => n === i);
    if (!visitors) {
      exclusive++;
      continue;
    }
    if (staff.length < visitors.length) {
      sites++;
      total += visitors.length - staff.length;
    }
  }
  return (
    (sites
      ? sites + " 處捷徑 · 員工從入口到各處合計少走 " + total + " 格"
      : "員工專用 · 不作遊客通路") +
    (exclusive ? " · " + exclusive + " 處仍缺遊客步道" : "")
  );
}
type Box = (
  c: string,
  a: number,
  b: number,
  d: number,
  u: number,
  v: number,
  w: number,
) => { rotation: { y: number } };
export function staffMark(w: World, p: number, box: Box) {
  const jade = "15615a",
    gold = "f1b950",
    ivory = "fff2d3";
  // Paint stays on the horizontal core; ramps use the shared paved surface.
  box(jade, 0, 0.012, 0, 1.24, 0.022, 1.24);
  box(gold, 0, 0.031, 0, 0.84, 0.019, 0.54);
  box(jade, 0, 0.044, -0.045, 0.84, 0.012, 0.056);
  for (const sign of [-1, 1])
    box(ivory, sign * 0.17, 0.042, 0.32, 0.058, 0.02, 0.15);
  box(ivory, 0, 0.042, 0.387, 0.4, 0.02, 0.05);
  box(ivory, 0, 0.054, -0.04, 0.112, 0.011, 0.141);
  for (const n of links(w, p)) {
    const t = w.land[n].type;
    const dx = x(n) - x(p),
      dz = z(n) - z(p);
    if (t === "員工道" && w.land[n].h === w.land[p].h) {
      for (const k of [0.84, 1.26])
        box(
          jade,
          dx * k,
          0.015,
          dz * k,
          dx ? 0.28 : 0.12,
          0.023,
          dx ? 0.12 : 0.28,
        );
    }
    if (!publicWay(t)) continue;
    // Two hazard-striped bollards and a red two-sided restricted-entry sign.
    const place = (
      c: string,
      side: number,
      y: number,
      span: number,
      height: number,
      depth: number,
    ) =>
      box(
        c,
        dx * 0.68 + dz * side,
        y,
        dz * 0.68 - dx * side,
        dx ? depth : span,
        height,
        dx ? span : depth,
      );
    for (const s of [-0.95, 0.95]) {
      place(jade, s, 0.41, 0.13, 0.82, 0.13);
      for (const h of [0.51, 0.67]) place(gold, s, h, 0.143, 0.07, 0.143);
      place(ivory, s, 0.824, 0.14, 0.03, 0.14);
    }
    place(jade, 0.95, 0.97, 0.07, 0.32, 0.07);
    place("a03924", 0.95, 1.17, 0.48, 0.4, 0.084);
    place(ivory, 0.95, 1.17, 0.337, 0.084, 0.092);
  }
}
