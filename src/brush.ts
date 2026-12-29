import { care } from "./care.ts";
import { location } from "./plots.ts";
import { network } from "./utilities.ts";
import {
  N,
  deliveryPath,
  edit,
  gate,
  near,
  supplySites,
  toolCost,
  x,
  z,
  type Tool,
  type World,
} from "./world.ts";

export const shapes = ["矩形", "圓形", "連線"] as const;
export const strokes = [
  "抬升",
  "壓低",
  "平整",
  "柔化",
  "蓄水",
  "植林",
  "疏植",
  "移樹",
] as const;
export type Shape = (typeof shapes)[number];
export type Stroke = (typeof strokes)[number];
export type Brush = {
  a: number;
  b: number;
  shape: Shape;
  stroke: Stroke;
  level: number;
};
export type BrushQuote = {
  cells: number[];
  changed: number[];
  errors: Map<number, string>;
  price: number;
  earth: number;
  steep: number;
  warnings: string[];
  world?: World;
};
const valid = (p: number) => Number.isSafeInteger(p) && p >= 0 && p < N * N;
const inside = (col: number, row: number) =>
  col >= 0 && col < N && row >= 0 && row < N;
export function brushCells(a: number, b: number, shape: Shape): number[] {
  if (!valid(a) || !valid(b) || !shapes.includes(shape)) return [];
  const i = x(a),
    j = z(a),
    dx = x(b) - i,
    dz = z(b) - j;
  const cells: number[] = [];
  if (shape === "連線") {
    // Four-connected line. Canonical ordering keeps corner ties identical
    // when the player drags the end of a canal back to its start.
    if (a > b) return brushCells(b, a, shape).reverse();
    let u = 0,
      v = 0;
    const w = Math.abs(dx),
      h = Math.abs(dz);
    while (true) {
      cells.push(i + u * Math.sign(dx) + N * (j + v * Math.sign(dz)));
      if (u === w && v === h) break;
      if ((2 * u + 1) * h < (2 * v + 1) * w) u++;
      else v++;
    }
  } else
    for (let p = 0; p < N * N; p++) {
      const u = x(p) - i,
        v = z(p) - j;
      if (
        shape === "圓形"
          ? u * u + v * v <= dx * dx + dz * dz
          : u * (u - dx) <= 0 && v * (v - dz) <= 0
      )
        cells.push(p);
    }
  return cells;
}
export function shiftBrush(b: Brush, dx: number, dz: number) {
  if (
    !Number.isSafeInteger(dx) ||
    !Number.isSafeInteger(dz) ||
    ![b.a, b.b].every((p) => inside(x(p) + dx, z(p) + dz))
  )
    return;
  const step = dx + N * dz;
  return { ...b, a: b.a + step, b: b.b + step };
}
function height(w: World, p: number, b: Brush) {
  const h = w.land[p].h;
  if (b.stroke === "抬升") return h + 1;
  if (b.stroke === "壓低") return h - 1;
  if (b.stroke === "平整" || b.stroke === "蓄水") return b.level;
  if (b.stroke === "柔化") {
    // Read all neighbours from the same original surface. A pass reduces
    // peaks and hollows by at most one level, without directional bias.
    const ns = near(p),
      sum = ns.reduce((n, q) => n + w.land[q].h - h, 0);
    return h + (Math.abs(sum) * 2 >= ns.length ? Math.sign(sum) : 0);
  }
  return h;
}
export function compareAccess(w: World, next: World) {
  for (const n of supplySites(next)) {
    if (!deliveryPath(next, gate, n) && deliveryPath(w, gate, n))
      return location(n) + " 補給中斷，請為 " + w.land[n].type + " 留出通道";
  }
  for (const [i, a] of w.animals.entries()) {
    const was = care(w, a),
      now = care(next, next.animals[i]);
    if (was.water && !now.water)
      return a.species + " " + a.id + " 會失去飲水點";
    if (
      (was.tray !== undefined && now.tray === undefined) ||
      (was.stock && !now.stock)
    )
      return a.species + " " + a.id + " 會失去可達食臺";
  }
}
export function quoteBrush(w: World, b: Brush): BrushQuote {
  const cells = brushCells(b.a, b.b, b.shape);
  const q: BrushQuote = {
    cells,
    changed: [],
    price: 0,
    earth: 0,
    steep: 0,
    errors: new Map(),
    warnings: [],
  };
  if (
    !cells.length ||
    !strokes.includes(b.stroke) ||
    !Number.isSafeInteger(b.level) ||
    Math.abs(b.level) > 3
  ) {
    q.errors.set(b.a, "選區、工具或高度無效");
    return q;
  }
  const plans = new Map<number, Tool[]>();
  for (const p of cells) {
    const c = w.land[p];
    if (b.stroke === "疏植" && (x(p) + z(p) - x(b.a) - z(b.a)) % 2 !== 0)
      continue;
    const target = height(w, p, b);
    if (p === gate) {
      q.errors.set(p, "入口需保留");
      continue;
    }
    if (b.stroke === "移樹") {
      if (c.type === "草地") continue;
      if (c.type !== "林木") {
        q.errors.set(p, "只可移除林木");
        continue;
      }
      plans.set(p, ["拆除"]);
      continue;
    }
    const pond = b.stroke === "蓄水",
      trees = b.stroke === "植林" || b.stroke === "疏植";
    if (
      (pond && c.type === "池塘" && target === c.h) ||
      (trees && c.type === "林木")
    )
      continue;
    if (c.type !== "草地") {
      q.errors.set(
        p,
        c.type === "池塘" && pond
          ? "原池水位不同，請改選高度"
          : c.type + " 占用",
      );
      continue;
    }
    if (Math.abs(target) > 3) {
      q.errors.set(p, "已達三階高度上限");
      continue;
    }
    const delta = target - c.h;
    const moves: Tool[] = Array(Math.abs(delta)).fill(
      delta > 0 ? "升高" : "降低",
    );
    q.earth += moves.length * toolCost("升高");
    if (pond) moves.push("池塘");
    if (trees) moves.push("林木");
    if (moves.length) plans.set(p, moves);
  }
  q.changed = [...plans.keys()];
  for (const steps of plans.values())
    for (const tool of steps) q.price += toolCost(tool);
  if (!q.errors.size && !q.changed.length)
    q.errors.set(b.a, "選區已符合設定，沒有施工項目");
  if (q.errors.size) return q;
  if (w.cash < q.price) {
    q.errors.set(b.a, "資金不足，尚缺 $" + (q.price - w.cash));
    return q;
  }
  // Use the real single-cell operation, on one isolated transaction. Failure
  // discards all earlier path changes, construction stress, and expenses.
  const next = structuredClone(w);
  for (const [p, steps] of plans)
    for (const tool of steps) {
      const error = edit(next, p, tool);
      if (error) {
        q.errors.set(p, error);
        return q;
      }
    }
  const blocked = compareAccess(w, next);
  if (blocked) {
    q.errors.set(b.a, blocked);
    return q;
  }
  const diff = (park: World, a: number, b: number) =>
    Math.abs(park.land[a].h - park.land[b].h);
  for (const p of q.changed)
    for (const n of near(p)) {
      if (plans.has(n) && n < p) continue;
      if (diff(next, p, n) > 1 && diff(w, p, n) <= 1) q.steep++;
    }
  if (q.steep)
    q.warnings.push(q.steep + " 處新陡坡，高差超過一階，無法步行通過");
  const grid = network(next);
  if (grid) {
    const before = network(w);
    for (const site of grid.sites)
      if (site.issue && site.issue !== before?.byCell.get(site.p)?.issue)
        q.warnings.push(
          location(site.p) + " " + site.kind + " · " + site.issue,
        );
  }
  if (next.cash !== w.cash - (w.expedition?.backing?.float ? 0 : q.price) || next.spent !== w.spent + q.price)
    throw Error("地景計價與施工不一致");
  q.world = next;
  return q;
}
