import { tileAt } from "./board.ts";
import {
  deliveryPath,
  edit,
  gate,
  hire,
  links,
  N,
  route,
  toolCost,
  x,
  z,
  type Species,
  type Tool,
  type World,
} from "./world.ts";
import { assess } from "./welfare.ts";
import { setMixing, predatorPair } from "./mixing.ts";
import { openLedger } from "./finance.ts";
import { isFelid } from "./felids.ts";
import { location } from "./plots.ts";

export type Proposal = {
  error: string;
  world?: World;
  cost?: number;
  cells?: number[];
  detail?: string;
};

// Both paddocks have a separate service entrance and shoreline. Opening
// the central gap is a deliberate, reversible risk-management exercise.
export function boundaryPark(source: World, hunter: Species): Proposal {
  if (!isFelid(hunter) && hunter !== "異齒龍") return { error: "請選示範物種" };
  if (
    source.animals.length ||
    source.staff ||
    source.guests.length ||
    source.land.some((c, p) => p !== gate && (c.type !== "草地" || c.h))
  )
    return { error: "請先另存，再從平坦的空地新園建造" };
  const w = structuredClone(source);
  openLedger(w);
  const err = setMixing(w, "風險管理");
  if (err) return { error: err };
  const jobs: [number, Tool][] = [];
  for (let j = 4; j <= 10; j++)
    for (let i = 3; i <= 11; i++) {
      const p = tileAt(i,j);
      if (j === 4 || j === 10 || i === 3 || i === 11 || (i === 7 && j !== 7))
        jobs.push([
          p,
          [64, 70].includes(p)
            ? "工作門"
            : [65, 69].includes(p)
              ? "觀景臺"
              : "圍欄",
        ]);
    }
  for (const p of [22, 37, 52, 51, 50, 49, 53, 54, 55]) jobs.push([p, "步道"]);
  jobs.push(
    [79, "食臺"],
    [85, "食臺"],
    [124, "池塘"],
    [130, "池塘"],
    [111, hunter],
    [113, "梅花鹿"],
  );
  for (const [p, t] of jobs) {
    const error = edit(w, p, t);
    if (error) return { error: t + " · " + error };
  }
  hire(w, true);
  w.open = false;
  return { error: "", world: w, cost: source.cash - w.cash };
}

function territory(w: World, start: number, exclude: Set<number>) {
  const cells = new Set([start]);
  for (const p of cells)
    for (const n of links(w, p))
      if (!exclude.has(n) && ["草地", "食臺", "池塘"].includes(w.land[n].type))
        cells.add(n);
  return cells;
}

// Every successful cut must intersect this path. Try a one-cell opening
// first, then straight sections on each axis. Never erase an existing facility.
export function partition(w: World): Proposal {
  if (w.watch?.incident) return { error: "救援結束後才能施工" };
  if (w.mixing?.mode !== "風險管理")
    return { error: "此工具用於風險管理中的獵物隔離" };
  const blocked = new Set<number>();
  for (const a of w.animals) {
    blocked.add(a.p);
    if (a.t) blocked.add(a.path[0]);
  }
  for (const a of w.animals) {
    const targets = new Set(
      w.animals
        .filter((b) => predatorPair(a.species, b.species))
        .map((b) => b.p),
    );
    if (!targets.size) continue;
    const path = route(w, a.p, true, (p) => targets.has(p));
    if (!path) continue;
    const end = path.at(-1)!;
    const region = territory(w, a.p, new Set());
    const plans = new Map<string, number[]>();
    for (const p of path
      .slice(0, -1)
      .sort(
        (a, b) =>
          Math.abs(path.indexOf(a) + 1 - path.length / 2) -
          Math.abs(path.indexOf(b) + 1 - path.length / 2),
      )) {
      for (const axis of [undefined, x, z]) {
        const cells = axis
          ? [...region].filter((q) => axis(q) === axis(p)).sort((i, j) => i - j)
          : [p];
        if (
          cells.length > 5 ||
          cells.some((q) => blocked.has(q) || w.land[q].type !== "草地")
        )
          continue;
        plans.set(cells.join(), cells);
      }
    }
    let error = "無安全直線可封閉。先緊急分流，再等動物讓路或縮小缺口至五格內";
    for (const cells of [...plans.values()].sort(
      (a, b) => a.length - b.length,
    )) {
      const side = territory(w, a.p, new Set(cells));
      if (side.has(end)) continue;
      const next = structuredClone(w);
      const cost = cells.length * toolCost("圍欄");
      if (w.cash < cost) return { error: "隔離資金不足，至少需 $" + cost };
      let fail = "";
      for (const p of cells) {
        fail = edit(next, p, "圍欄");
        if (fail) break;
      }
      if (fail) {
        error = fail;
        continue;
      }
      const involved = next.animals.filter((b) => region.has(b.p));
      const reports: string[] = [];
      let reject = "";
      for (const b of involved) {
        const { info, space, reserved } = assess(next, b);
        const who = b.species + " " + b.id;
        if (
          !info.water ||
          info.tray === undefined ||
          !deliveryPath(next, gate, info.tray) ||
          space < reserved
        ) {
          reject = who + " 分隔後需有可補給的食臺、飲水與足夠成體空間";
          break;
        }
        if (
          involved.some(
            (other) =>
              other.species === b.species &&
              side.has(other.p) !== side.has(b.p),
          )
        ) {
          reject = "請先把同種動物引導至同側";
          break;
        }
        reports.push(who + " · " + space + " 格 · 食臺 " + location(info.tray));
      }
      if (reject) {
        error = reject;
        continue;
      }
      if (
        involved.some((b) =>
          involved.some(
            (c) =>
              predatorPair(b.species, c.species) &&
              !!route(next, b.p, true, (p) => p === c.p),
          ),
        )
      ) {
        error = "仍有其他獵食者與獵物相通，請先手動分區";
        continue;
      }
      next.mixing!.alerts = next.mixing!.alerts.filter(
        (pair) =>
          !involved.some((b) => b.id === pair.hunter || b.id === pair.target),
      );
      // Switch back to strict separation only when every enclosure permits it.
      setMixing(next, "分隔");
      return {
        error: "",
        world: next,
        cost,
        cells,
        detail: reports.join("\n"),
      };
    }
    return { error };
  }
  return { error: "沒有連通的獵食者與獵物" };
}
