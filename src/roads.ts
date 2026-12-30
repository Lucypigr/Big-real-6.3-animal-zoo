import { shiftTile as moveBy, tileAt } from "./board.ts";
import { estimateBridge } from "./bridge.ts";
import { crewRoute } from "./staffRoad.ts";
import { arcCells, brushCells, compareAccess } from "./brush.ts";
import { inUse } from "./flight.ts";
import { inUse as staffBusy } from "./personnel.ts";
import { safetyLock } from "./safety.ts";
import { cutsCounter } from "./workshop.ts";
import { network } from "./utilities.ts";
import {
  edit,
  gate,
  links,
  near,
  publicWay,
  route,
  serviceWay,
  toolCost,
  N,
  x,
  z,
  type World,
} from "./world.ts";

export const modes = ["避障", "沿線", "先橫", "先直", "矩形", "曲線"] as const;
type Mode = (typeof modes)[number];
export type Road = {
  tool: "步道" | "員工道" | "圍欄" | "棧橋";
  points: number[];
  mode: Mode;
  width: 1 | 3;
  door?: number;
};
export type Estimate = {
  cells: number[];
  changed: number[];
  errors: Map<number, string>;
  price: number;
  slopes: number;
  warning?: string;
  world?: World;
};
const valid = (p: number) => Number.isSafeInteger(p) && p >= 0 && p < 2025;
function reusable(w: World, p: number, b: Road) {
  if(w.land[p].front!==undefined)return false;
  const type = w.land[p].type;
  if (b.tool === "員工道")
    return (
      type === "員工道" ||
      type === "入口" ||
      type === "步道" ||
      (publicWay(type) && b.points.includes(p))
    );
  return b.tool === "步道"
    ? type === "步道" ||
        type === "入口" ||
        (publicWay(type) && b.points.includes(p))
    : type === "工作門" || type === "圍欄";
}
function obstacle(w: World, p: number, b: Road) {
  if (w.land[p].wingOf!==undefined)return "建築後場占用";
  if (reusable(w, p, b)) return "";
  const t = w.land[p].type;
  if (t !== "草地") return t + " 占用";
  if (w.enrichment?.[p]) return "富化設施占用";
  if (b.tool === "步道" && cutsCounter(w, p)) return "櫃台背面需保留";
  if (w.animals.some((a) => inUse(a, p))) return "動物使用中";
  if (
    w.keeper?.p === p ||
    w.keeper?.path[0] === p ||
    w.vet?.staff.p === p ||
    w.vet?.staff.path.includes(p) ||
    (w.personnel && staffBusy(w, p)) ||
    (w.watch && safetyLock(w, p))
  )
    return "員工或救援使用中";
  return "";
}
function segment(w: World, a: number, b: number, plan: Road) {
  const line = (p: number, q: number) => brushCells(p, q, "連線");
  if (plan.mode === "避障") {
    // Constrain each edge to the same graph as walking. Route returns
    // the destination without the starting cell, including on the reverse trip.
    const path = route(
      w,
      a,
      true,
      (p) => p === b,
      (_, p) => !obstacle(w, p, plan),
    );
    if (path) return [a, ...path];
  }
  if (plan.mode === "先橫" || plan.mode === "先直") {
    const bend = plan.mode === "先橫" ? tileAt(x(b),z(a)) : tileAt(x(a),z(b));
    return [...line(a, bend), ...line(bend, b).slice(1)];
  }
  return line(a, b);
}
export function estimateRoad(w: World, b: Road): Estimate {
  if (b?.tool === "棧橋") return estimateBridge(w, b);
  const q: Estimate = {
    cells: [],
    changed: [],
    errors: new Map(),
    price: 0,
    slopes: 0,
  };
  const fail = (p: number, s: string) => {
    if (!q.errors.has(p)) q.errors.set(p, s);
    return q;
  };
  if (
    !b ||
    !Array.isArray(b.points) ||
    b.points.length < 2 ||
    b.points.length > 2025 ||
    !b.points.every(p=>valid(p)&&!!w.land[p]) ||
    !modes.includes(b.mode) ||
    !["步道", "員工道", "圍欄"].includes(b.tool) ||
    ![1, 3].includes(b.width) ||
    (b.tool !== "步道" && b.width !== 1) ||
    (b.door !== undefined && (b.tool !== "圍欄" || !valid(b.door)))
  )
    return fail(gate, "請重選有效的起訖與工具");
  const [a, d] = b.points;
  let points = b.points;
  if (b.mode === "矩形") {
    if (
      points.length !== 2 ||
      Math.abs(x(a) - x(d)) < 2 ||
      Math.abs(z(a) - z(d)) < 2
    )
      return fail(d, "矩形需至少三格寬、三格長");
    points = [a, tileAt(x(d),z(a)), d, tileAt(x(a),z(d)), a];
  }
  const spine = [a];
  if (b.mode === "曲線") {
    if (points.length % 2 !== 1) return fail(d, "每段曲線需要控制點與終點");
    for (let i = 2; i < points.length; i += 2) {
      const part = arcCells(points[i - 2], points[i - 1], points[i]);
      if (!part.length) return fail(points[i], "起點與終點不能重合");
      spine.push(...part.slice(1));
    }
  } else
    for (let i = 1; i < points.length; i++)
      spine.push(...segment(w, points[i - 1], points[i], b).slice(1));
  if (spine.length === 1) return fail(a, "請選不同的起點和終點");
  // Handles steer the curve but are not waypoints for service entrances.
  if (b.mode === "曲線")
    b = { ...b, points: b.points.filter((_, i) => i % 2 === 0) };
  const footprint = new Set(spine);
  const slopes = new Set<number>();
  for (let j = 1; j < spine.length; j++) {
    const p = spine[j - 1],
      n = spine[j],
      h = Math.abs(w.land[n].h - w.land[p].h);
    if (h > 1) fail(n, "高差超過一階，請先整地或改道");
    else if (h) slopes.add(Math.min(p, n) * 2025 + Math.max(p, n));
    if (b.width === 3) {
      const side = x(p) === x(n) ? 1 : N;
      for (const tile of [p, n])
        for (const sign of [-1, 1]) {
          const edge = moveBy(tile,side===1?sign:0,side===N?sign:0);
          if (!near(tile, w).includes(edge)) {
            fail(tile, "加寬超出園界");
            continue;
          }
          footprint.add(edge);
          if (Math.abs(w.land[tile].h - w.land[edge].h) > 1)
            fail(edge, "路肩落差過大，請先整地");
        }
    }
  }
  q.slopes = slopes.size;
  q.cells = [...footprint];
  const doors = b.door;
  if (doors !== undefined) {
    if (!footprint.has(doors)) fail(doors, "工作門須在選線上");
    const sides = near(doors, w).filter(
      (n) => footprint.has(n) || ["工作門", "圍欄"].includes(w.land[n].type),
    );
    if (sides.length !== 2 || (x(sides[0])!==x(sides[1])&&z(sides[0])!==z(sides[1])))
      fail(doors, "工作門需在直段中間，避開轉角與交叉處");
    if (
      links(w, doors).filter(
        (n) => !footprint.has(n) && serviceWay(w.land[n].type),
      ).length !== 2
    )
      fail(doors, "門兩側須有員工可通行的通道");
  }
  const tool = (p: number) => (doors === p ? "工作門" : b.tool);
  for (const p of q.cells) {
    const err = obstacle(w, p, b);
    if (err) {
      fail(p, err);
      continue;
    }
    if (reusable(w, p, b) && !(p === doors && w.land[p].type === "圍欄"))
      continue;
    q.changed.push(p);
    q.price += toolCost(tool(p));
  }
  if (q.errors.size) return q;
  if (!q.changed.length) return fail(a, "這段已經完工");
  if (w.cash < q.price) return fail(a, "資金不足，尚缺 $" + (q.price - w.cash));
  const next = structuredClone(w);
  for (const p of q.changed) {
    const error = edit(next, p, tool(p));
    if (error) return fail(p, error);
  }
  if (b.tool === "步道" && !route(next, gate, false, (p) => p === a))
    return fail(a, "請銜接入口，可從入口起線或追加一段");
  if (b.tool === "員工道" && !crewRoute(next, gate, (n) => n === a))
    return fail(a, "員工道需銜接入口或已連通的步道");
  const access = compareAccess(w, next);
  if (access) return fail(a, access);
  const grid = network(next),
    before = grid && network(w);
  const issues = grid?.sites.filter(
    (s) => s.issue && s.issue !== before?.byCell.get(s.p)?.issue,
  );
  if (issues?.length) q.warning = issues.length + " 處新增水電異常，請檢查管網";
  if (
    next.cash !== w.cash - (w.expedition?.backing?.float ? 0 : q.price) ||
    next.spent !== w.spent + q.price
  )
    throw Error("路線報價與施工不一致");
  q.world = next;
  return q;
}
