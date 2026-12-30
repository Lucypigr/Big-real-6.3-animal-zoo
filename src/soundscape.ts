import { width as sideOf, tileAt } from "./board.ts";
import { catalog, N, x, z, type World } from "./world.ts";
import { center, pitch } from "./terrain.ts";
export type Ear = {
  target: { x: number; z: number };
  alpha: number;
  radius: number;
};
export type Cue = "step" | "wing" | "splash" | "sip" | "bite" | "cup" | "build";
export function acoustic(w: World, p: number, cam: Ear) {
  const dx = center(x(p)) - cam.target.x,
    dz = center(z(p)) - cam.target.z;
  const distance = Math.hypot(dx, dz);
  const pan =
    (-Math.sin(cam.alpha) * dx + Math.cos(cam.alpha) * dz) /
    Math.max(4, distance);
  // Sample the horizontal segment to the orbit target. Count each blocker once.
  let gain = 1 / (1 + (distance / 7) ** 2 + (cam.radius / 20) ** 2),
    prev = p;
  const n = Math.ceil((distance * 2) / pitch);
  for (let i = 1; i < n; i++) {
    const u = Math.round(x(p) - (dx * i) / n / pitch),
      v = Math.round(z(p) - (dz * i) / n / pitch);
    if (u < 0 || v < 0 || u >= sideOf(w) || v >= sideOf(w)) break;
    const q = tileAt(u,v);
    if (q === prev) continue;
    prev = q;
    const t = w.land[q].type;
    if (t === "林木" || t === "圍欄") gain *= 0.78;
    if (t === "茶屋" || t === "禮品店" || t === "觀景臺") gain *= 0.5;
  }
  return { pan: Math.max(-1, Math.min(1, pan)), gain };
}
// Observe only committed ticks. A load or gap discards previous positions.
export function soundEvents() {
  let previous: World | undefined,
    time = -1,
    sales = 0;
  const positions = new Map<number, number>(),
    stock = new Map<number, number>();
  return (w: World, emit: (cue: Cue, p: number) => void) => {
    if (previous === w && time === w.time) return;
    const continuous = previous === w && w.time === time + 1;
    if (!continuous) {
      positions.clear();
      stock.clear();
    }
    for (const a of w.animals) {
      const old = positions.get(a.id),
        domain = catalog[a.species].domain;
      positions.set(a.id, a.p);
      const last = a.journal?.at(-1);
      if (last?.at === w.time && last.kind === "飲水") emit("sip", a.p);
      else if (last?.at === w.time && last.kind === "進食")
        emit(domain === "水生" ? "splash" : "bite", a.p);
      else if (continuous && old !== undefined && old !== a.p) {
        if (domain === "飛行") emit("wing", a.p);
        else if (domain !== "水生")
          emit(
            w.land[old].type === "池塘" || w.land[a.p].type === "池塘"
              ? "splash"
              : "step",
            a.p,
          );
      }
    }
    for (let i = 0; i < w.land.length; i++) {
      const cell = w.land[i];
      if (cell.type !== "茶屋" && !cell.gift) {
        stock.delete(i);
        continue;
      }
      if (continuous && w.sales + (w.retail?.income ?? 0) > sales && (stock.get(i) ?? 0) > cell.stock)
        emit("cup", i);
      stock.set(i, cell.stock);
    }
    previous = w;
    time = w.time;
    sales = w.sales + (w.retail?.income ?? 0);
  };
}
