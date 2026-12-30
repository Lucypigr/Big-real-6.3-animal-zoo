import { shiftTile as moveBy } from "./board.ts";
import { compareAccess } from "./brush.ts";
import { assess } from "./welfare.ts";
import {x,z, N, atEdge, edit, near, toolCost, type World } from "./world.ts";

// Move straight runs of ordinary fence out one tile. Seal the new boundary
// before removing any old segments, even though all edits are on a copy.
export function penPlan(w: World, id: number, side: number) {
  const index = w.animals.findIndex((a) => a.id === id);
  const report = assess(w, w.animals[index]);
  const gap = report.reserved - report.space;
  if (gap <= 0) return { issue: "目前陸地面積已足夠" };
  const inside = report.info.cells;
  if ([...inside].some(p=>atEdge(p,w))) return { issue: "請先封閉展區" };
  const protectedCells = new Set<number>();
  for (const a of w.animals)
    if (!inside.has(a.p))
      for (const p of assess(w, a).info.cells) protectedCells.add(p);
  const cells: number[] = [],
    wall: number[] = [];
  const by=(p:number,d:number)=>moveBy(p,Math.abs(d)===1?d:0,Math.abs(d)===N?d/N:0);
  const offsets = [-N, 1, N, -1];
  const plain = (p: number) => !w.land[p].surface && !w.land[p].bush;
  for (const turn of [0, 1, 3, 2]) {
    const dir = (side + turn) % 4;
    const step = offsets[dir],
      along = dir % 2 ? N : 1;
    const runs = [...inside]
      .map((p) => by(p,step))
      .filter((p) => {
        if (atEdge(p, w) || w.land[p].type !== "圍欄" || !plain(p)) return false;
        const outer = by(p,step),
          tile = w.land[outer];
        return (
          w.land[by(p,-along)].type === "圍欄" &&
          w.land[by(p,along)].type === "圍欄" &&
          tile.type === "草地" &&
          tile.h === w.land[p].h &&
          tile.h === w.land[by(p,-step)].h &&
          !inside.has(outer) &&
          !protectedCells.has(outer) &&
          plain(outer) &&
          !wall.includes(outer) &&
          !cells.includes(p)
        );
      })
      .sort((a,b)=>along===1?x(a)-x(b):z(a)-z(b));
    if (!turn && !runs.length) return { issue: "該側沒有可外移的直線圍欄" };
    // Prefer a contiguous run centered on the existing wall.
    while (runs.length && cells.length < gap) {
      let best = 0,
        len = 0;
      for (let i = 0; i < runs.length;) {
        let end = i + 1;
        while (end < runs.length && runs[end] === by(runs[end-1],along)) end++;
        if (end - i > len) {
          best = i;
          len = end - i;
        }
        i = end;
      }
      const count = Math.min(len, gap - cells.length);
      const part = runs.splice(best + Math.floor((len - count) / 2), count);
      cells.push(...part);
      wall.push(...part.map((p) => by(p,step)));
    }
    if (cells.length === gap) break;
  }
  if (cells.length < gap)
    return { issue: "外側同高空地或直線圍欄不足，請手動擴建" };
  const cost = wall.length * (toolCost("圍欄") + toolCost("拆除"));
  if (w.cash < cost) return { issue: "資金不足，尚缺 $" + (cost - w.cash) };
  const next = structuredClone(w);
  for (const p of wall) {
    const error = edit(next, p, "圍欄");
    if (error) return { issue: error };
  }
  for (const p of cells) {
    const error = edit(next, p, "拆除");
    if (error) return { issue: error };
  }
  const after = assess(next, next.animals[index]);
  const actual = after.info.cells;
  if (
    after.space < after.reserved ||
    actual.size !== inside.size + gap ||
    ![...inside, ...cells].every((p) => actual.has(p)) ||
    w.cash - next.cash !== cost
  )
    return { issue: "展區範圍或費用已改變，請手動核對" };
  const blocked = compareAccess(w, next);
  if (blocked) return { issue: blocked };
  return { next, cells, wall };
}
