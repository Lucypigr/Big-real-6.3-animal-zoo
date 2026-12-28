import { fresh, gate, price, catalog, N, near, type World } from "./world.ts";
const int = (n: number) => Number.isSafeInteger(n) && n >= 0;
const cell = (n: number) => int(n) && n < N * N;
function requireValue(ok: boolean) {
  if (!ok) throw Error("存檔格式無效，原有進度不變");
}
export function decode(raw: string): { world: World; date: string } {
  requireValue(raw.length <= 3000000);
  const data = JSON.parse(raw),
    w: World = data.world;
  requireValue(
    typeof data.date === "string" && Number.isFinite(Date.parse(data.date)),
  );
  requireValue(
    w.version === 1 && w.land.length === N * N && w.land[gate].type === "入口",
  );
  for (const key of Object.keys(fresh()) as (keyof World)[])
    requireValue(typeof w[key] === typeof fresh()[key]);
  requireValue(
    [w.next, w.time, w.seed, w.sales, w.tickets, w.views, w.spent].every(int) &&
      Number.isSafeInteger(w.cash) &&
      w.cash === 6000 + w.sales + w.tickets - w.spent,
  );
  requireValue(
    Array.isArray(w.animals) &&
      Array.isArray(w.guests) &&
      w.animals.length <= 225 &&
      w.guests.length <= 200,
  );
  const ids = new Set<number>();
  for (const a of [...w.animals, ...w.guests]) {
    requireValue(
      int(a.id) &&
        a.id > 0 &&
        a.id < w.next &&
        !ids.has(a.id) &&
        cell(a.p) &&
        Number.isFinite(a.t) &&
        a.t >= 0 &&
        a.t < 1,
    );
    ids.add(a.id);
    requireValue(
      Array.isArray(a.path) &&
        a.path.length < N * N &&
        (a.t === 0 || a.path.length > 0) &&
        a.path.every(
          (d, i) => cell(d) && near(i ? a.path[i - 1] : a.p).includes(d),
        ),
    );
  }
  for (const a of w.animals)
    requireValue(
      Object.hasOwn(catalog, a.species) &&
        typeof a.action === "string" &&
        (a.arrivalFrom === undefined || near(a.p).includes(a.arrivalFrom)) &&
        (a.mealSource === undefined ||
          (a.species === "錦鯉" &&
            a.action === "進食" &&
            near(a.p).includes(a.mealSource) &&
            w.land[a.mealSource].type === "食臺" &&
            w.land[a.mealSource].h === w.land[a.p].h)) &&
        (a.species !== "錦鯉" ||
          [a.p, ...a.path].every(
            (p) => w.land[p].type === "池塘" && w.land[p].h === w.land[a.p].h,
          )) &&
        int(a.timer) &&
        [a.thirst, a.hunger, a.energy, a.health].every(
          (v) => Number.isFinite(v) && v >= 0 && v <= 100,
        ),
    );
  for (const g of w.guests)
    requireValue(
      cell(g.goal) &&
        int(g.phase) &&
        g.phase <= 2 &&
        int(g.wait) &&
        int(g.budget),
    );
  const queued = new Set<number>();
  w.land.forEach((c, p) => {
    requireValue(
      Object.hasOwn(price, c.type) &&
        (p === gate || c.type !== "入口") &&
        Number.isInteger(c.h) &&
        Math.abs(c.h) <= 3 &&
        int(c.service) &&
        int(c.stock) &&
        Array.isArray(c.queue) &&
        c.queue.length <= 6,
    );
    for (const id of c.queue) {
      requireValue(
        !queued.has(id) &&
          w.guests.some((g) => g.id === id && g.goal === p && g.p === p),
      );
      queued.add(id);
    }
  });
  return data;
}
