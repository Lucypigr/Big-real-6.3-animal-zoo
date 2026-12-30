import { compareAccess } from "./brush.ts";
import { assess, targets } from "./welfare.ts";
import {
  catalog,
  deliveryPath,
  edit,
  gate,
  near,
  pondAccess,
  toolCost,
  type World,
} from "./world.ts";

// Move a single unoccupied artificial water cell to the same pool before
// reopening a dry receiving edge. Do not merge basins or drain occupied lanes.
export function shoreRepair(w: World, site: number) {
  const cost = toolCost("池塘") + toolCost("拆除");
  if (
    w.land[site]?.type !== "食臺" ||
    deliveryPath(w, gate, site) ||
    w.cash < cost
  )
    return;
  const edges = near(site, w);
  if (!edges.every((p) => w.land[p].type === "池塘")) return;
  const level = w.land[site].h;
  const animals = w.animals.map((a) => assess(w, a));
  for (const shore of edges) {
    const c = w.land[shore];
    if (
      c.h !== level ||
      c.naturalPond ||
      w.utilities?.waterLoss[shore] ||
      w.animals.some(
        (a) =>
          a.p === shore || a.path.includes(shore) || a.mealSource === shore,
      )
    )
      continue;
    const { cells } = pondAccess(w, shore);
    const anchor = [...cells].find((p) => p !== shore);
    if (anchor === undefined) continue;
    const fringe = new Set([...cells].flatMap(p=>near(p,w)));
    for (const water of fringe) {
      const t = w.land[water];
      if (
        t.type !== "草地" ||
        t.h !== level ||
        t.bush ||
        t.surface ||
        animals.some(
          (r) =>
            catalog[r.species].domain !== "水生" && r.info.cells.has(water),
        ) ||
        near(water, w).some((n) => w.land[n].type === "池塘" && !cells.has(n))
      )
        continue;
      const next = structuredClone(w);
      if (edit(next, water, "池塘") || edit(next, shore, "拆除")) continue;
      if (!deliveryPath(next, gate, site) || compareAccess(w, next)) continue;
      const after = pondAccess(next, anchor).cells;
      if (
        after.size !== cells.size ||
        !after.has(water) ||
        !edges.some((n) => after.has(n))
      )
        continue;
      if (
        animals.some((r, i) => {
          const updated = assess(next, next.animals[i]);
          return (
            updated.info.peers < r.info.peers ||
            updated.space < r.space ||
            updated.line < Math.min(r.line, targets[r.species].line) ||
            updated.coverage.trays.size < r.coverage.trays.size
          );
        })
      )
        continue;
      return { next, water, shore, cost };
    }
  }
}
