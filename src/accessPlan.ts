import { shoreRepair } from "./shoreRepair.ts";
import { location } from "./plots.ts";
import {
  deliveryPath, apron,
  gate,
  links,
  near,
  route,
  keeperWay,
  receivingEdges,
  supplySites,
  edit,
  toolCost,
  type Tool,
  type World,
} from "./world.ts";

export const blockedSites = (w: World) =>
  supplySites(w).filter((p) => !deliveryPath(w, gate, p));
// A single edit cannot sever a route that avoids its cell. Only simulate
// the transaction when a previously served station has no bypass.
export function supplyRisk(w: World, tile: number, tool: Tool) {
  if (!keeperWay(w, w.land[tile].type)) return;
  const blocked = new Map([[tile, 1]]);
  const atRisk = supplySites(w).filter(
    (p) =>
      p !== tile &&
      !deliveryPath(w, gate, p, blocked) &&
      deliveryPath(w, gate, p),
  );
  if (!atRisk.length) return;
  const draft = structuredClone(w);
  if (edit(draft, tile, tool)) return;
  const lost = atRisk.filter((p) => !deliveryPath(draft, gate, p));
  if (!lost.length) return;
  // Do not charge for unrelated outages or undo the proposed construction.
  const repair = gatePlan(draft, new Set(lost), tile);
  return { draft, lost, repair, cost: w.cash - draft.cash };
}

export function gatePlan(source: World, only?: Set<number>, exclude?: number) {
  const draft = structuredClone(source);
  const pending = () => blockedSites(draft).filter((p) => !only || only.has(p));
  let blocked = pending();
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
      if (tile === exclude || c.type !== "圍欄") continue;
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
      blocked = pending();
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
  locate: (tile: number, shop?:number) => void,
  back: () => void,
) {
  const before = JSON.stringify(w);
  const plan = gatePlan(w);
  p.id = "accessPlan";
  const label = (i: number) => w.land[i].type + " " + location(i);
  const flooded = plan.blocked.filter(
    (site) =>
      w.land[site].type === "食臺" &&
      near(site, w).every((n) => w.land[n].type === "池塘"),
  );
  const unresolved = plan.blocked.filter((site) => !flooded.includes(site));
  p.textContent =
    "補給通道檢查 · 已暫停\n" +
    (plan.initial.length
      ? "中斷 " +
        plan.initial.length +
        " 站 · 加門可接通 " +
        (plan.initial.length - plan.blocked.length) +
        " 站\n" +
        plan.changes
          .map(
            (c) =>
              "門 " +
              location(c.tile) +
              " → " +
              c.stations.map(label).join("、"),
          )
          .join("\n") +
        (unresolved.length
          ? "\n仍中斷 " + unresolved.map(label).join("、") + "\n" + plan.reason
          : "")
      : "目前沒有中斷的站點。") +
    "\n" +
    (w.staff ? "通路不保證即時送達。" : "請至營運聘請補給員。") +
    (plan.changes.length ? "加門只改圍欄，遊客不能進入。" : "");
  for (const site of supplySites(w)) {
    const d=apron(w,site);
    if (d===undefined) continue;
    const path=deliveryPath(w,gate,site);
    const reason=w.land[d].type!=="員工道" ? "需鋪員工道" :
      Math.abs(w.land[d].h-w.land[site].h)>1 ? "高差過大" : "後路不通";
    const status=path?.at(-1)===d ? "後門卸貨" : reason+(path?"，改走店面":"，補給中斷");
    action(label(site)+" · "+status+" "+location(d),()=>locate(d,site));
  }
  if (plan.changes.length)
    action("加裝 " + plan.changes.length + " 扇門 $" + plan.cost, () => {
      if (JSON.stringify(w) !== before) return back();
      commit(plan.draft);
    });
  for (const site of flooded) {
    const swap = shoreRepair(w, site);
    if (!swap) {
      p.textContent +=
        "\n" +
        location(site) +
        " 食臺四面環水。岸路修復需 $" +
        (toolCost("池塘") + toolCost("拆除")) +
        " 和同高空地，請等動物離開岸邊再試。";
      continue;
    }
    p.textContent +=
      "\n" +
      location(site) +
      " 食臺四面環水。可先在 " +
      location(swap.water) +
      " 補一格池塘，再將 " +
      location(swap.shore) +
      " 還原草地，保留水域格數。";
    action("修復 " + location(site) + " 岸路 $" + swap.cost, () =>
      JSON.stringify(w) === before ? commit(swap.next) : back(),
    );
  }
  if (w.keeper?.cart && !plan.initial.length) {
    const alt = detourPlan(w);
    if (alt.changes.length) {
      p.textContent +=
        "\n另有食臺需穿越活動區。可選外側卸貨路線，減少動物擋路。\n" +
        alt.changes
          .map(
            ({ tile, stations }) =>
              "門 " + location(tile) + " → " + label(stations[0]),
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
