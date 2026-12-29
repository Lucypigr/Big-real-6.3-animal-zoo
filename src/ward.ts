import { care } from "./care.ts";
import { allocate } from "./finance.ts";
import { applied } from "./research.ts";
import { links, type World } from "./world.ts";

export type Ward = {
  ids: number[];
  examined: number[];
  queued: number[];
  started: number;
  stable: number;
  duration: number;
};
export type Clearance = Record<number, number>;
export const protection = 1200;

// The whole connected enclosure becomes a temporary ward. Use physical
// boundaries here, including the dry bank shared by aquatic and land animals.
export function residents(w: World, id: number) {
  const first = w.animals.find((a) => a.id === id);
  if (!first) return [];
  const cells = new Set([first.p]);
  for (const p of cells)
    for (const n of links(w, p)) {
      if (["食臺", "池塘", "草地"].includes(w.land[n].type)) cells.add(n);
    }
  return w.animals.filter((a) => cells.has(a.p));
}
export function sheltered(w: World, id: number) {
  return !!w.vet?.ward?.ids.includes(id);
}
export function protectedContact(w: World, id: number) {
  const r = w.vet?.clearance?.[id];
  return sheltered(w, id) || (r !== undefined && w.time - r < protection);
}
export function quoteWard(w: World, id: number) {
  const members = residents(w, id);
  return {
    members,
    cost: 50 + 15 * members.length,
    duration: applied(w, "醫療") ? 150 : 200,
  };
}
export function openWard(w: World, id: number) {
  const v = w.vet;
  if (!v) return "請先聘用獸醫";
  if (v.ward) return "一次只能照護一區";
  if (w.watch?.incident) return "先完成救援";
  const { members, cost, duration } = quoteWard(w, id);
  if (!members.length) return "找不到個體";
  if (
    members.some(
      (a) => a.brood || w.animals.some((b) => b.brood?.sire === a.id),
    )
  )
    return "請先完成繁育";
  if (w.cash < cost) return "休養區經費不足";
  w.cash -= cost;
  w.spent += cost;
  allocate(w, "vet", cost);
  const ids = members.map((a) => a.id);
  const queued = ids.filter((i) => i !== v.target && !v.orders.includes(i));
  v.ward = { ids, queued, examined: [], started: w.time, stable: 0, duration };
  v.orders.push(...queued);
  return "";
}
export function obstacle(w: World) {
  const v = w.vet!,
    q = v.ward!;
  if (w.watch?.incident) return "安全警報中";
  const members = residents(w, q.ids[0]);
  if (
    members.length !== q.ids.length ||
    members.some((a) => !q.ids.includes(a.id))
  )
    return "棲地成員變動，請恢復分隔或取消重設";
  if (q.examined.length !== q.ids.length) {
    if (v.wear >= 4) return "請排休返站保養";
    if (!v.duty) return "請讓獸醫開始值班";
    if (!v.stock && members.some((a) => a.health < 100))
      return "請排休返站補藥";
    return "等待巡診，請確認工作區和到岸通路";
  }
  for (const a of members) {
    const label = "#" + a.id + " ";
    if (a.health < 100 || v.cases[a.id]) return label + "需治療";
    if (Math.max(a.hunger, a.thirst) > 85) return label + "等待飲食恢復";
    const info = care(w, a);
    if (!info.water || !info.stock) return label + "請接通飲水和補足食臺";
    if (info.waterFault) return label + "請恢復水質和過濾";
  }
  return "";
}
export function wardTick(w: World) {
  const v = w.vet!;
  if (v.clearance && w.time % 10 === 0) {
    for (const [id, at] of Object.entries(v.clearance))
      if (w.time - at >= protection) delete v.clearance[+id];
    if (!Object.keys(v.clearance).length) delete v.clearance;
  }
  const q = v.ward;
  if (q && (w.time - q.started) % 10 === 0) {
    q.stable = obstacle(w) ? 0 : Math.min(q.duration, q.stable + 10);
  }
}
export function closeWard(w: World, cancel = false) {
  const v = w.vet,
    q = v?.ward;
  if (!v || !q) return "尚無休養區";
  if (!cancel) {
    const issue = obstacle(w);
    if (issue) return issue;
    if (q.stable < q.duration) return "穩定觀察尚未完成";
    v.clearance ??= {};
    for (const id of q.ids) v.clearance[id] = w.time;
  }
  if (cancel) v.orders = v.orders.filter((id) => !q.queued.includes(id));
  delete v.ward;
  return "";
}
export function validWard(w: World) {
  const v = w.vet!,
    q = v.ward,
    r = v.clearance;
  const ids = (a: number[]) =>
    Array.isArray(a) &&
    a.length > 0 &&
    a.length <= w.animals.length &&
    new Set(a).size === a.length &&
    a.every((id) => w.animals.some((b) => b.id === id));
  const date = (t: number) => Number.isSafeInteger(t) && t >= 0 && t <= w.time;
  return (
    (q === undefined ||
      (!!q &&
        ids(q.ids) &&
        date(q.started) &&
        [150, 200].includes(q.duration) &&
        Number.isInteger(q.stable) &&
        q.stable >= 0 &&
        q.stable % 10 === 0 &&
        q.stable <= Math.min(q.duration, w.time - q.started) &&
        Array.isArray(q.queued) &&
        new Set(q.queued).size === q.queued.length &&
        q.queued.every((id) => q.ids.includes(id)) &&
        Array.isArray(q.examined) &&
        new Set(q.examined).size === q.examined.length &&
        q.examined.every((id) => q.ids.includes(id)) &&
        q.examined.length <= v.checks &&
        (!q.stable || q.ids.length === q.examined.length))) &&
    (r === undefined ||
      (!!r &&
        typeof r === "object" &&
        !Array.isArray(r) &&
        Object.keys(r).length <= v.checks &&
        Object.entries(r).every(
          ([id, t]) =>
            id === String(+id) &&
            ids([+id]) &&
            date(t) &&
            t >= 150 &&
            w.time - t < protection + 10,
        )))
  );
}
