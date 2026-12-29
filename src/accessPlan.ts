import {
  deliveryPath,
  gate,
  links,
  route,
  keeperWay,
  receivingEdges,
  supplySites,
  edit,
  toolCost,
  type World,
} from "./world.ts";
import { coord } from "./survey.ts";

export const blockedSites = (w: World) =>
  supplySites(w).filter((p) => !deliveryPath(w, gate, p));
export function gatePlan(source: World) {
  const draft = structuredClone(source);
  let blocked = blockedSites(draft);
  const initial = blocked.slice();
  const changes: { tile: number; stations: number[] }[] = [];
  const unit = toolCost("工作門");
  let reason = "";
  // Probe only existing fences. Adjacency is cached by elevation, but
  // deliveryPath checks walkability against the live tile at each step.
  while (blocked.length) {
    if (draft.cash < unit) {
      reason = "資金不足";
      break;
    }
    const candidates = [];
    for (const [tile, c] of draft.land.entries()) {
      if (c.type !== "圍欄") continue;
      c.type = "工作門";
      let distance = 0;
      const stations = blocked.filter((p) => {
        const path = deliveryPath(draft, gate, p);
        if (path) distance += path.length;
        return !!path;
      });
      c.type = "圍欄";
      if (stations.length) candidates.push({ tile, stations, distance });
    }
    candidates.sort(
      (a, b) =>
        b.stations.length - a.stations.length ||
        a.distance - b.distance ||
        a.tile - b.tile,
    );
    let installed = false;
    for (const { tile, stations } of candidates) {
      const err = edit(draft, tile, "工作門");
      if (err) {
        reason = err;
        continue;
      }
      changes.push({ tile, stations });
      blocked = blockedSites(draft);
      installed = true;
      reason = "";
      break;
    }
    if (!installed) {
      reason ||= "單扇門無法接通，請補步道、調整高差或啟用巡迴補給";
      break;
    }
  }
  return {
    initial,
    changes,
    blocked,
    reason,
    cost: draft.spent - source.spent,
    draft,
  };
}
// A path can be legal and still enter a one-tile bottleneck in an enclosure.
// Probe for a route that only needs the last tile inside the habitat.
function exposure(w: World, p: number) {
  const zone = new Set([p]);
  for (const t of zone)
    for (const n of links(w, t))
      if (["食臺", "池塘", "草地"].includes(w.land[n].type)) zone.add(n);
  return zone;
}
export function detourPlan(source: World) {
  const draft = structuredClone(source);
  const changes: { tile: number; stations: number[] }[] = [];
  for (const p of supplySites(draft)) {
    if (draft.land[p].type !== "食臺" || draft.cash < toolCost("工作門"))
      continue;
    const zone = exposure(draft, p),
      ends = receivingEdges(draft, p);
    const safe = () =>
      route(
        draft,
        gate,
        true,
        (d) => ends.includes(d),
        (t, d) => keeperWay(draft, t) && (!zone.has(d) || ends.includes(d)),
      );
    if (!deliveryPath(draft, gate, p) || safe()) continue;
    const options = [];
    for (const tile of new Set([...zone].flatMap((t) => links(draft, t)))) {
      const c = draft.land[tile];
      if (c.type !== "圍欄") continue;
      c.type = "工作門";
      const path = safe();
      c.type = "圍欄";
      if (path)
        options.push({
          tile,
          length: path.length,
          direct: ends.includes(tile),
        });
    }
    for (const { tile } of options.sort(
      (a, b) => Number(b.direct) - Number(a.direct) || a.length - b.length,
    )) {
      if (!edit(draft, tile, "工作門")) {
        changes.push({ tile, stations: [p] });
        break;
      }
    }
  }
  return { draft, changes, cost: draft.spent - source.spent };
}
export function accessPanel(
  w: World,
  p: HTMLElement,
  action: (label: string, fn: () => void) => HTMLButtonElement,
  commit: (draft: World) => void,
  locate: (tile: number) => void,
  back: () => void,
) {
  const before = JSON.stringify(w);
  const plan = gatePlan(w);
  p.id = "accessPlan";
  const label = (i: number) => w.land[i].type + " " + coord(i);
  p.textContent =
    "補給通道檢查 · 已暫停\n" +
    (plan.initial.length
      ? "中斷 " +
        plan.initial.length +
        " 站 · 可接通 " +
        (plan.initial.length - plan.blocked.length) +
        " 站\n" +
        plan.changes
          .map(
            (c) =>
              "門 " + coord(c.tile) + " → " + c.stations.map(label).join("、"),
          )
          .join("\n") +
        (plan.blocked.length
          ? "\n仍中斷 " +
            plan.blocked.map(label).join("、") +
            "\n" +
            plan.reason
          : "")
      : "目前沒有中斷的站點。") +
    "\n" +
    (w.staff ? "通路不保證即時送達。" : "請至營運聘請補給員。") +
    "只把圍欄改為工作門，遊客不能進入。";
  if (plan.changes.length)
    action("加裝 " + plan.changes.length + " 扇門 $" + plan.cost, () => {
      if (JSON.stringify(w) !== before) return back();
      commit(plan.draft);
    });
  if (w.keeper?.cart && !plan.initial.length) {
    const alt = detourPlan(w);
    if (alt.changes.length) {
      p.textContent +=
        "\n另有食臺需穿越活動區。可選外側卸貨路線，減少動物擋路。\n" +
        alt.changes
          .map(
            ({ tile, stations }) =>
              "門 " + coord(tile) + " → " + label(stations[0]),
          )
          .join("\n");
      action("加開卸貨通道 $" + alt.cost, () =>
        JSON.stringify(w) === before ? commit(alt.draft) : back(),
      );
    }
  }
  action("返回營運", back);
  for (const tile of plan.initial)
    action("定位" + label(tile), () => locate(tile));
}
