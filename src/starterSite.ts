// A narrow enclosure inside the clearing reserved by regions.ts. Score only
// intact footprints. Never recommend bulldozing, draining or grading a tile.
import {
  N,
  gate,
  deliveryPath,
  route,
  edit,
  visibleAnimals,
  toolCost,
  type Tool,
  type World,
} from "./world.ts";
import { guide } from "./guide.ts";
import type { Spot } from "./lessonSite.ts";
type Lot = { p: number; tool: Tool };
function footprint(left: number, right: number, side: number, tea: number) {
  const lots: Lot[] = [];
  const add = (p: number, tool: Tool) => lots.push({ p, tool });
  add(tea, "茶屋");
  add(gate + N, "步道");
  add(gate + N + side, "步道");
  add(gate + 2 * N, "觀景臺");
  add(gate + 2 * N + side, "工作門");
  for (let z = 2; z <= 6; z++)
    for (let x = left; x <= right; x++) {
      if (x !== left && x !== right && z !== 2 && z !== 6) continue;
      const p = z * N + x;
      if (!lots.some((l) => l.p === p)) add(p, "圍欄");
    }
  add(gate + 3 * N + side, "食臺");
  add(gate + 4 * N - side, "池塘");
  add(gate + 3 * N, "赤狐");
  return lots;
}
const plans = [
  [4, 10],
  [4, 9],
  [5, 10],
].flatMap(([left, right]) =>
  [-1, 1].flatMap((side) =>
    [gate - 1, gate + 1, gate + N - side].map((tea) =>
      footprint(left, right, side, tea),
    ),
  ),
);
// Keep the approach outside the enclosure, with the service door beside
// the deck. A fixed order lets a partially built site survive a reload.
function wing(center: number, row: number, side: number, tea: number) {
  const step = Math.sign(center - gate);
  const lots: Lot[] = [{ p: tea, tool: "茶屋" }];
  for (let i = gate; i !== center; i += step)
    lots.push({ p: N + i, tool: "步道" });
  for (let j = 1; j < row; j++) lots.push({ p: j * N + center, tool: "步道" });
  const deck = row * N + center;
  const service = deck - N + side;
  if (!lots.some((l) => l.p === service))
    lots.push({ p: service, tool: "步道" });
  for (const l of footprint(4, 10, side, tea).slice(3))
    lots.push({ p: l.p + deck - (gate + 2 * N), tool: l.tool });
  return lots;
}
const wings = [2, 3, 4, 5, 6, 7, 8, 9].flatMap((row) =>
  [4, 10, 3, 11].flatMap((center) =>
    [-1, 1].flatMap((side) =>
      [gate - 1, gate + 1].map((tea) => wing(center, row, side, tea)),
    ),
  ),
);
export function starterSite(w: World, outer = false): Spot {
  const stop = (label: string, p = gate) => ({ p, label });
  if (w.animals.length) return stop("已有動物，請用現地指引");
  let issue: Spot | undefined;
  let minimum = Infinity;
  for (const plan of outer ? wings : plans) {
    const deck = plan.find((l) => l.tool === "觀景臺")!.p;
    const tray = plan.find((l) => l.tool === "食臺")!.p;
    const missing = plan.filter((l) => w.land[l.p].type !== l.tool);
    if (
      plan.some(({ p }) => w.land[p].h !== 0) ||
      missing.some(
        ({ p }) =>
          w.land[p].type !== "草地" || w.land[p].bush || w.land[p].surface,
      )
    )
      continue;
    const first = missing[0];
    const cost = missing.reduce((sum, l) => sum + toolCost(l.tool), 0);
    if (cost >= minimum) continue;
    const preview = structuredClone(w);
    // Quote only a buildable site, including access for guests and staff.
    preview.cash = Math.max(preview.cash, cost);
    let failed = false;
    for (const l of missing) {
      const reason = edit(preview, l.p, l.tool);
      if (reason) {
        issue ??= stop(reason, l.p);
        failed = true;
        break;
      }
    }
    if (failed) continue;
    const goals = guide(preview);
    if (
      !goals.slice(0, 5).every(([done]) => done) ||
      !visibleAnimals(preview, deck).length ||
      !route(preview, gate, false, (p) => p === deck) ||
      !deliveryPath(preview, gate, tray)
    )
      continue;
    if (cost > w.cash) {
      minimum = cost;
      issue = stop("小園尚需 $" + cost + "，請先籌款", first.p);
      continue;
    }
    return {
      ...first,
      label:
        first.tool +
        " $" +
        toolCost(first.tool) +
        " · 餘 " +
        missing.length +
        " 步",
    };
  }
  return (
    issue ??
    stop(
      outer
        ? "側翼沒有可連通的平地，請改用小園逐格"
        : "入口受阻，請改用側翼小園或現地指引",
    )
  );
}
