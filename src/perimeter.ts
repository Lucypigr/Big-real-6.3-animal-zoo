import { shiftTile as moveBy } from "./board.ts";
import {
  N,
  atEdge,
  toolCost,
  edit,
  deliveryPath,
  gate,
  catalog,
  type World,
} from "./world.ts";
import { care } from "./care.ts";

type Animal = World["animals"][number];
// A one-cell bay keeps both end posts and adds a continuous U of three rails.
// The same topology recognises renovated blueprint plots after a save/load.
const by=(p:number,d:number)=>moveBy(p,Math.abs(d)===1?d:0,Math.abs(d)===N?d/N:0);
function bay(p: number, out: number) {
  const across = Math.abs(out) === 1 ? N : 1;
  const ends = [by(p,-across),by(p,across)];
  const wall = [by(by(p,out),-across),by(p,out),by(by(p,out),across)];
  return { ends, wall };
}
const directions = () => [-1, 1, -N, N];
export function extended(w: World, p: number) {
  if (atEdge(p, w) || w.land[p].type !== "草地") return false;
  return directions().some((out) => {
    const { ends, wall } = bay(p, out);
    return [...ends, ...wall].every(
      (i) => w.land[i].type === "圍欄" && w.land[i].h === w.land[p].h,
    );
  });
}
export type Extension = {
  id: number;
  kind: "外移圍欄";
  tile: number;
  wall: number[];
  cost: number;
};
function* options(w: World, a: Animal) {
  if (catalog[a.species].domain === "水生") return;
  const { cells } = care(w, a);
  if ([...cells].some(p=>atEdge(p,w))) return;
  for (const [tile, c] of w.land.entries()) {
    if (c.type !== "圍欄" || atEdge(tile, w)) continue;
    for (const out of directions()) {
      if (!cells.has(by(tile,-out)) || w.land[by(tile,-out)].h !== c.h) continue;
      const { ends, wall } = bay(tile, out);
      if (!ends.every((i) => w.land[i].type === "圍欄" && w.land[i].h === c.h))
        continue;
      if (!wall.every((i) => w.land[i].type === "草地" && w.land[i].h === c.h))
        continue;
      yield {
        id: a.id,
        kind: "外移圍欄" as const,
        tile,
        wall,
        cost: toolCost("拆除") + wall.length * toolCost("圍欄"),
      };
    }
  }
}
function build(w: World, p: Extension) {
  for (const i of p.wall) if (edit(w, i, "圍欄")) return false;
  return edit(w, p.tile, "拆除") === "";
}
function safe(w: World, p: Extension) {
  if (w.cash < p.cost) return false;
  const copy = structuredClone(w);
  if (!build(copy, p)) return false;
  for (const [i, b] of w.animals.entries()) {
    const before = care(w, b).cells;
    const after = care(copy, copy.animals[i]).cells;
    if ([...before].some((q) => !after.has(q))) return false;
    if (b.id === p.id) {
      if (!after.has(p.tile) || after.size !== before.size + 1) return false;
    } else if (
      after.has(p.tile) &&
      !before.has(w.animals.find((a) => a.id === p.id)!.p)
    )
      return false;
  }
  return w.land.every(
    (t, i) =>
      !["茶屋", "禮品店", "食臺"].includes(t.type) ||
      !deliveryPath(w, gate, i) ||
      !!deliveryPath(copy, gate, i),
  );
}
export function extension(w: World, a: Animal) {
  for (const p of options(w, a)) if (safe(w, p)) return p;
}
export function extend(w: World, plan: Extension) {
  const a = w.animals.find((b) => b.id === plan.id);
  if (a)
    for (const p of options(w, a)) {
      if (
        p.tile !== plan.tile ||
        p.cost !== plan.cost ||
        p.wall.length !== plan.wall.length ||
        p.wall.some((v, i) => v !== plan.wall[i])
      )
        continue;
      if (!safe(w, p)) break;
      // Synchronous replay of the checked edits preserves live actor references.
      if (!build(w, p)) throw Error("圍欄施工與預檢結果不一致");
      return "";
    }
  return "條件已變動，請重新選址";
}
