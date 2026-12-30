import { shiftTile as moveBy, tileAt } from "./board.ts";
import { sound } from "./crowdNoise.ts";
import { bushPrice, transplant, validBush, type Bush } from "./shrubs.ts";
import { coat, priceOf, validSurface, type Surface } from "./surface.ts";
import {
  planting,
  validPlanting,
  viewingGaps,
  type Planting,
  type Wood,
} from "./woodland.ts";
import { care } from "./care.ts";
import { location } from "./plots.ts";
import { network } from "./utilities.ts";
import {
  N,
  deliveryPath,
  edit,
  gate,
  near,
  pondAccess,
  supplySites,
  toolCost,
  x,
  z,
  type Tool,
  type World,
} from "./world.ts";

export const shapes = ["矩形", "圓形", "連線", "曲線"] as const;
export const strokes = [
  "抬升",
  "壓低",
  "平整",
  "柔化",
  "蓄水",
  "植林",
  "疏植",
  "移樹",
  "調水位",
  "退水",
  "群落",
  "地表",
  "灌叢",
] as const;
export type Shape = (typeof shapes)[number];
export type Stroke = (typeof strokes)[number];
export type Brush = Planting & {
  bush?: Bush | "移除灌叢";
  surface?: Surface | "原貌";
  a: number;
  b: number;
  shape: Shape;
  stroke: Stroke;
  level: number;
  bend?: number;
  width?: 1 | 3;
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
const valid = (p: number) => Number.isSafeInteger(p) && p >= 0 && p < 2025;
const inside = (col: number, row: number) =>
  col >= 0 && col < N && row >= 0 && row < N;
// Sample a quadratic Bezier on a reversible integer grid. Fill diagonal
// crossings with the same orthogonal links used by walking and swimming.
export function arcCells(a: number, bend: number, b: number) {
  if (![a, bend, b].every(valid) || a === b) return [];
  const path = [a],
    steps = 4 * N;
  for (let i = 1; i <= steps; i++) {
    const j = steps - i;
    const axis = (coord: (p: number) => number) =>
      Math.round(
        (j * j * coord(a) + 2 * i * j * coord(bend) + i * i * coord(b)) /
          (steps * steps),
      );
    const p = tileAt(axis(x),axis(z));
    const last = path.at(-1)!;
    if (p !== last) path.push(...brushCells(last, p, "連線").slice(1));
  }
  return path;
}
export function brushCells(
  a: number,
  b: number,
  shape: Shape,
  bend?: number,limit=225,
): number[] {
  if (!valid(a) || !valid(b) || !shapes.includes(shape)) return [];
  if (shape === "曲線") return [...new Set(arcCells(a, bend!, b))];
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
      cells.push(tileAt(i+u*Math.sign(dx),j+v*Math.sign(dz)));
      if (u === w && v === h) break;
      if ((2 * u + 1) * h < (2 * v + 1) * w) u++;
      else v++;
    }
  } else
    for (let p = 0; p < limit; p++) {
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
export function shiftBrush(b: Brush, dx: number, dz: number,limit=15) {
  if (
    !Number.isSafeInteger(dx) ||
    !Number.isSafeInteger(dz) ||
    ![b.a, b.b, ...(b.shape === "曲線" ? [b.bend!] : [])].every((p) =>
      tileAt(x(p)+dx,z(p)+dz)>=0&&x(p)+dx<limit&&z(p)+dz<limit,
    )
  )
    return;
  const step = dx + N * dz;
  return {
    ...b,
    a: moveBy(b.a,dx,dz),
    b: moveBy(b.b,dx,dz),
    ...(b.bend !== undefined ? { bend: moveBy(b.bend,dx,dz) } : {}),
  };
}
function height(w: World, p: number, b: Brush) {
  const h = w.land[p].h;
  if (b.stroke === "抬升") return h + 1;
  if (b.stroke === "壓低") return h - 1;
  if (b.stroke === "平整" || b.stroke === "蓄水") return b.level;
  if (b.stroke === "柔化") {
    // Read all neighbours from the same original surface. A pass reduces
    // peaks and hollows by at most one level, without directional bias.
    const ns = near(p, w),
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
// A connected lake can still leave slower swimmers hungry. Report the
// longest shortest swim to a stocked shore without changing animal AI.
function feedingRange(w: World, changed: number[]) {
  const done = new Set<number>();
  let farthest = 0,
    missing = 0;
  for (const p of changed) {
    if (w.land[p].type !== "池塘" || done.has(p)) continue;
    const { cells, stations } = pondAccess(w, p);
    const distances = new Map<number, number>();
    for (const cell of cells) {
      done.add(cell);
      if (near(cell, w).some((n) => stations.has(n))) distances.set(cell, 0);
    }
    if (!distances.size) {
      missing++;
      continue;
    }
    for (const [cell, distance] of distances) {
      farthest = Math.max(farthest, distance);
      for (const n of near(cell, w))
        if (cells.has(n) && !distances.has(n)) distances.set(n, distance + 1);
    }
  }
  if (missing) return missing + " 片水域缺同高有料食臺，養魚前請沿岸設置";
  if (farthest)
    return "最遠需游 " + farthest + " 格到食臺旁，長水道建議分段供餐";
}
export function quoteBrush(w: World, b: Brush): BrushQuote {
  const path = brushCells(b.a, b.b, b.shape, b.bend,w.land.length);
  if(path.some(p=>!w.land[p]))path.length=0;
  const wide = b.width === 3 && (b.shape === "曲線" || b.shape === "連線");
  const cells = wide
    ? [...new Set(path.flatMap((p) => [p, ...near(p, w)]))]
    : path;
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
    !validPlanting(b) ||
    (b.bush !== "移除灌叢" && !validBush("草地", b.bush)) ||
    (b.surface !== "原貌" && !validSurface("草地", b.surface)) ||
    (b.width !== undefined && b.width !== 1 && b.width !== 3) ||
    !Number.isSafeInteger(b.level) ||
    Math.abs(b.level) > 3
  ) {
    q.errors.set(b.a, "選區、工具或高度無效");
    return q;
  }
  for(const p of cells)if(w.land[p].wingOf!==undefined)q.errors.set(p,"建築後場不可施工");
  if(q.errors.size)return q;
  if (b.stroke === "灌叢") {
    const value = b.bush === "移除灌叢" ? undefined : (b.bush ?? "山蕨");
    for (const p of cells) {
      const c = w.land[p];
      if ((c.type === "草地" || c.type === "林木") && c.bush !== value)
        q.changed.push(p);
    }
    q.price = q.changed.length * bushPrice(value);
    q.warnings.push(
      (value ?? "移除灌叢") +
        " · 每格 $" +
        bushPrice(value) +
        " · 保留中央通道",
    );
    if (!q.changed.length) q.errors.set(b.a, "沒有可調整的灌叢位置");
    else if (q.price > w.cash)
      q.errors.set(b.a, "資金不足，尚缺 $" + (q.price - w.cash));
    else {
      const next = structuredClone(w);
      for (const p of q.changed) transplant(next, p, value);
      q.world = next;
      if (w.quiet) {
        const before = sound(w).index,
          after = sound(next).index;
        const impacts = w.animals.filter((a) => before[a.p] !== after[a.p]);
        if (!impacts.length) q.warnings.push("目前動物所在位置噪音不變");
        else {
          q.warnings.push(
            "目前噪音下降 " +
              impacts.filter((a) => before[a.p] > after[a.p]).length +
              " 隻 · 上升 " +
              impacts.filter((a) => before[a.p] < after[a.p]).length +
              " 隻",
          );
          for (const a of impacts.slice(0, 3))
            q.warnings.push(
              a.species +
                " #" +
                a.id +
                " · " +
                before[a.p] +
                " → " +
                after[a.p],
            );
        }
      } else q.warnings.push("啟用噪音模擬後可預估影響");
    }
    return q;
  }
  if (b.stroke === "地表") {
    const value = b.surface === "原貌" ? undefined : (b.surface ?? "苔地");
    for (const p of cells) {
      const c = w.land[p];
      if ((c.type === "草地" || c.type === "林木") && c.surface !== value)
        q.changed.push(p);
    }
    q.price = q.changed.length * priceOf(value);
    q.warnings.push(
      (value ?? "恢復原貌") +
        " · 每格 $" +
        priceOf(value) +
        " · 略過設施、水面及相同地表",
    );
    if (!q.changed.length) q.errors.set(b.a, "沒有可變更的草地或林木");
    else if (w.cash < q.price)
      q.errors.set(b.a, "資金不足，尚缺 $" + (q.price - w.cash));
    else {
      const next = structuredClone(w);
      for (const p of q.changed) coat(next, p, value);
      q.world = next;
    }
    return q;
  }
  const plans = new Map<number, Tool[]>();
  const selected = new Set(cells);
  if (wide && path.some((p) => near(p, w).length < 4))
    q.warnings.push("靠園界的筆刷已裁切");
  const wood = new Map<number, Wood>();
  const gaps = b.stroke === "群落" ? viewingGaps(w) : new Set<number>();
  let screened = 0;
  const checked = new Set<number>();
  for (const p of cells) {
    const c = w.land[p];
    if (b.stroke === "群落") {
      const kind = planting(w, p, b);
      if (!kind) continue;
      if (gaps.has(p)) {
        screened++;
        if (b.protectViews !== false) continue;
      }
      wood.set(p, kind);
      plans.set(p, ["林木"]);
      continue;
    }
    if (b.stroke === "疏植" && (x(p) + z(p) - x(b.a) - z(b.a)) % 2 !== 0)
      continue;
    const target = height(w, p, b);
    if (p === gate) {
      q.errors.set(p, "入口需保留");
      continue;
    }
    if (b.stroke === "調水位" || b.stroke === "退水") {
      if (c.type === "草地") continue;
      if (c.type !== "池塘") {
        q.errors.set(p, c.type + " 占用，請避開設施");
        continue;
      }
      const resize = b.stroke === "調水位";
      if (resize && c.h === b.level) continue;
      if (!checked.has(p)) {
        const pool = pondAccess(w, p);
        for (const tile of pool.cells) checked.add(tile);
        if (pool.count) q.errors.set(p, "請先安置這片水域中的動物");
        if (resize && [...pool.cells].some((tile) => !selected.has(tile)))
          q.errors.set(p, "調水位需圈住整片同高池塘");
      }
      if (c.naturalPond || w.utilities?.waterLoss[p]) {
        q.errors.set(p, "請保留天然水域，缺水池請先恢復供應");
        continue;
      }
      const moves: Tool[] = ["拆除"];
      if (resize) {
        const delta = b.level - c.h;
        q.earth += Math.abs(delta) * toolCost("升高");
        for (let i = 0; i < Math.abs(delta); i++)
          moves.push(delta > 0 ? "升高" : "降低");
        moves.push("池塘");
      }
      plans.set(p, moves);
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
  if (screened)
    q.warnings.push(
      (b.protectViews === false ? "將遮住觀景視線" : "已保留觀景視線") +
        " · " +
        screened +
        " 格",
    );
  if (wood.size) {
    const needles = [...wood.values()].filter((t) => t === "針葉").length;
    q.warnings.push(
      "針葉 " + needles + " 株 · 闊葉 " + (wood.size - needles) + " 株",
    );
  }
  q.changed = [...plans.keys()];
  for (const steps of plans.values())
    for (const tool of steps) q.price += toolCost(tool);
  if (!q.errors.size && !q.changed.length)
    q.errors.set(
      b.a,
      b.stroke === "群落"
        ? "沒有可種植的位置，請調整範圍、林型或密度"
        : "選區已符合設定，沒有施工項目",
    );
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
  for (const [p, kind] of wood) next.land[p].wood = kind;
  const blocked = compareAccess(w, next);
  if (blocked) {
    q.errors.set(b.a, blocked);
    return q;
  }
  const diff = (park: World, a: number, b: number) =>
    Math.abs(park.land[a].h - park.land[b].h);
  for (const p of q.changed)
    for (const n of near(p, w)) {
      if (plans.has(n) && n < p) continue;
      if (diff(next, p, n) > 1 && diff(w, p, n) <= 1) q.steep++;
    }
  if (q.steep)
    q.warnings.push(q.steep + " 處新陡坡，高差超過一階，無法步行通過");
  const feeding = feedingRange(next, q.changed);
  if (feeding) q.warnings.push(feeding);
  const grid = network(next);
  if (grid) {
    const before = network(w);
    for (const site of grid.sites)
      if (site.issue && site.issue !== before?.byCell.get(site.p)?.issue)
        q.warnings.push(
          location(site.p) + " " + site.kind + " · " + site.issue,
        );
  }
  if (
    next.cash !== w.cash - (w.expedition?.backing?.float ? 0 : q.price) ||
    next.spent !== w.spent + q.price
  )
    throw Error("地景計價與施工不一致");
  q.world = next;
  return q;
}
