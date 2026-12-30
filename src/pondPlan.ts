import { compareAccess } from "./brush.ts";
import { familySpace } from "./family.ts";
import { assess, targets } from "./welfare.ts";
import {
  catalog,
  deliveryPath,
  gate,
  supplySites,
  edit,
  near,
  pondAccess,
  toolCost,
  x,
  z,
  type World,
} from "./world.ts";

export type PondPlan = {
  cells: number[];
  cost: number;
  issue: string;
  next?: World;
  distance?: number;
};

// Only extend the current pool. Joining another basin would change its
// population, effective area, feeding lanes and breeding reservations.
export function pondPlan(
  w: World,
  id: number,
  side = 0,
  goal: "breeding" | "residents" = "breeding",
): PondPlan {
  const gapFor = (
    park: World,
    animal: World["animals"][number],
    report = assess(park, animal),
  ) =>
    goal === "breeding"
      ? familySpace(park, animal, report).gap
      : Math.max(0, report.reserved - report.space);
  const a = w.animals.find((b) => b.id === id);
  const fail = (issue: string, cost = 0) => ({ cells: [], cost, issue });
  if (!a || catalog[a.species].domain !== "水生") return fail("請選水生動物");
  const gap = gapFor(w, a);
  if (!gap) return fail("目前水域面積已足夠");
  const cost = gap * toolCost("池塘");
  if (w.cash < cost) return fail("資金不足，尚缺 $" + (cost - w.cash), cost);
  const { cells, stations } = pondAccess(w, a.p);
  const level = w.land[a.p].h;
  const protectedLand = new Set<number>();
  for (const b of w.animals) {
    if (catalog[b.species].domain !== "水生")
      for (const p of assess(w, b).info.cells) protectedLand.add(p);
  }
  const next = structuredClone(w);
  const served = supplySites(w).filter((p) => deliveryPath(w, gate, p));
  const added: number[] = [];
  const rank = (p: number) => [-z(p), x(p), z(p), -x(p)][side];
  while (added.length < gap) {
    const shore = new Set<number>();
    for (const p of cells) {
      for (const n of near(p, w)) {
        const tile = w.land[n];
        if (
          cells.has(n) ||
          tile.type !== "草地" ||
          tile.h !== level ||
          tile.surface ||
          tile.bush ||
          protectedLand.has(n)
        )
          continue;
        if (
          near(n, w).some(
            (q) =>
              w.land[q].type === "池塘" &&
              w.land[q].h === level &&
              !cells.has(q),
          )
        )
          continue;
        shore.add(n);
      }
    }
    const score = (p: number) =>
      near(p, w).reduce(
        (s, q) => s + (cells.has(q) ? 2 : stations.has(q) ? 1 : 0),
        0,
      );
    const sorted = [...shore].sort(
      (p, q) => rank(q) - rank(p) || score(q) - score(p) || p - q,
    );
    const chosen = sorted.find((p) => {
      const blocked = new Map([[p, 1]]);
      if (served.some((t) => !deliveryPath(next, gate, t, blocked)))
        return false;
      return !edit(next, p, "池塘");
    });
    if (chosen === undefined)
      return fail(
        "同高空岸不足，請換方向或手動整地。保留植栽、鋪面與相鄰池。",
        cost,
      );
    cells.add(chosen);
    added.push(chosen);
  }
  const blocked = compareAccess(w, next);
  if (blocked) return fail(blocked, cost);
  const animal = next.animals.find((b) => b.id === id)!;
  const report = assess(next, animal);
  if (gapFor(next, animal, report) || report.line < targets[a.species].line)
    return fail("仍缺同高直線泳道，請換方向或手動延伸水域", cost);
  if (w.cash - next.cash !== cost)
    return fail("施工費用已改變，請手動核對", cost);
  return {
    cells: added,
    cost,
    issue: "",
    next,
    distance: report.coverage.longest,
  };
}
