import { practice, studying, sweepTicks } from "./staffSkill.ts";
import { onShift } from "./shifts.ts";
import {assigned} from "./workzones.ts";
import { crewRoute,crewWay } from "./staffRoad.ts";
import {
  gate,
  links,
  move,
  keeperSpeed,
  serviceRules,
  type World,
} from "./world.ts";
import { allocate, openLedger } from "./finance.ts";

type Waste = { loose: number; sorted: number; bin: boolean };
type Cleaner = {
  id: -8;
  p: number;
  path: number[];
  t: number;
  job: number | null;
  work: number;
  rest: number;
  hours: number;
  duty: boolean;
  loose: number;
  sorted: number;
};
export type Cleaning = {
  version: 1;
  since: number;
  baseline: number;
  created: number;
  installed: number;
  sites: Record<number, Waste>;
  staff?: Cleaner;
  disposed: number;
  recycled: number;
  trips: number;
  priority?: number;
};
export const capacity = 6,
  haul = 8;
type Charge = "wages" | "maintenance" | "construction";
const sales = (w: World) =>
  Math.floor(w.sales / serviceRules.茶屋.fee) +
  (w.retail?.cards ?? 0) +
  (w.retail?.carvings ?? 0)+(w.amenities?.served??0);
const shop = (w: World, p: number) =>
  !!w.amenities?.sites[p] || ["茶屋", "禮品店"].includes(w.land[p]?.type);
const site = (s: Cleaning, p: number) =>
  (s.sites[p] ??= { loose: 0, sorted: 0, bin: false });
function pay(w: World, n: number, type: Charge) {
  w.cash -= n;
  w.spent += n;
  allocate(w, type, n);
}
export function enableCleaning(w: World) {
  if (w.cleaning) return "已啟用";
  openLedger(w);
  w.cleaning = {
    version: 1,
    since: w.time,
    baseline: sales(w),
    created: 0,
    installed: 0,
    sites: {},
    disposed: 0,
    recycled: 0,
    trips: 0,
  };
  return "";
}
export function recruitCleaner(w: World) {
  const s = w.cleaning;
  if (!s || s.staff) return "請先啟用清潔計畫，每園限一名清潔員";
  if (w.cash < 80) return "聘請需要 $80";
  pay(w, 80, "wages");
  s.staff = {
    id: -8,
    p: gate,
    path: [],
    t: 0,
    job: null,
    work: 0,
    hours: 0,
    duty: true,
    rest: 0,
    loose: 0,
    sorted: 0,
  };
  return "";
}
export function installBin(w: World, p: number) {
  const s = w.cleaning;
  if (!s || !shop(w, p)) return "請先啟用並選擇茶屋、禮品店或餐飲與衛生站";
  if (s.sites[p]?.bin) return "已有分類桶";
  if (w.cash < 32) return "設置需要 $32";
  pay(w, 32, "construction");
  s.installed++;
  site(s, p).bin = true;
  return "";
}
export function discard(w: World, p: number) {
  const s = w.cleaning!,
    d = site(s, p);
  s.created++;
  if (d.bin && d.sorted < capacity) d.sorted++;
  else d.loose++;
}
export function cleaningLock(w: World, p: number) {
  const s = w.cleaning!,
    k = s.staff,
    d = s.sites[p];
  if (k && (k.p === p || k.path.includes(p))) return "清潔員通行或作業中";
  if (d && (d.loose || d.sorted)) return "先至環境清潔派員回收";
  if (d?.bin) return "請先移除分類桶";
  return "";
}
export function removeBin(w: World, p: number) {
  const s = w.cleaning,
    d = s?.sites[p];
  if (!s || !d?.bin) return "尚未設置";
  if (d.loose || d.sorted || s.staff?.job === p) return "請先清空並完成作業";
  delete s.sites[p];
  return "";
}
export function dispatch(w: World, p: number) {
  const s = w.cleaning,
    k = s?.staff,
    d = s?.sites[p];
  if (!s || !k) return "請先聘請清潔員";
  if (!d || !(d.loose + d.sorted)) return "此處沒有垃圾";
  if (k.job === p) return "已在處理";
  if (!crewRoute(w, gate, (i) => i === p)) return "請先接通步道";
  s.priority = p;
  k.duty = true;
  return "";
}
export function status(s: Cleaning) {
  const k = s.staff;
  if (!k) return "未聘清潔員";
  if (k.rest) return "入口休息 · 剩 " + Math.ceil(k.rest / 10) + " 秒";
  if (k.job !== null)
    return (k.work ? "掃拾中" : "前往清掃") + (k.duty ? "" : " · 完成後下班");
  if (k.loose + k.sorted) return "運回入口 · " + (k.loose + k.sorted) + " 件";
  return k.duty ? "入口待命" : "已下班";
}
export const price = (s: Cleaning) => s.disposed * 5 + s.recycled * 2;
export const salary = (s: Cleaning) =>
  s.staff ? 80 + Math.floor(s.staff.hours / 100) * 12 : 0;
export function cleaningTick(w: World) {
  const s = w.cleaning!,
    k = s.staff!;
  // Finish a trip even after clocking out. Disposal and recycling are
  // charged only once the same worker brings the load back to the gate.
  if (!onShift(w,"清潔員")) { if(k.rest)k.rest--; return; }
  if (!k.duty && k.p === gate && !k.path.length && !k.loose && !k.sorted)
    return;
  if (++k.hours % 100 === 0) pay(w, 12, "wages");
  if (k.rest) {
    k.rest--;
    return;
  }
  if (w.skills?.清潔員?.remaining && studying(w, "清潔員")) return;
  if (k.path.length) {
    move(k, keeperSpeed);
    return;
  }
  if (k.job !== null) {
    if (++k.work < sweepTicks(w)) return;
    const d = s.sites[k.job];
    k.loose = Math.min(haul, d.loose);
    k.sorted = Math.min(haul - k.loose, d.sorted);
    d.loose -= k.loose;
    d.sorted -= k.sorted;
    if (!d.loose && !d.bin) delete s.sites[k.job];
    k.job = null;
    k.work = 0;
    k.path = crewRoute(w, k.p, (i) => i === gate)!;
    return;
  }
  if (k.loose + k.sorted) {
    s.disposed += k.loose;
    s.recycled += k.sorted;
    pay(w, k.loose * 5 + k.sorted * 2, "maintenance");
    k.loose = k.sorted = 0;
    practice(w, "清潔員");
    if (++s.trips % 3 === 0) k.rest = 40;
    return;
  }
  if (!k.duty || (w.time % 10 && s.priority === undefined)) return;
  const items = Object.keys(s.sites)
    .map(Number)
    .filter((p) => assigned(w,"清潔員",p) && (s.sites[p].loose || s.sites[p].sorted >= 4));
  const score = (p: number) => s.sites[p].loose * 10 + s.sites[p].sorted;
  const p = s.priority ?? items.sort((a, b) => score(b) - score(a) || a - b)[0];
  if (p === undefined) return;
  const path = crewRoute(w, gate, (i) => i === p);
  if (!path) return;
  k.job = p;
  k.path = path;
  delete s.priority;
}
export function validCleaning(w: World) {
  const s = w.cleaning;
  if (s === undefined)
    return (
      w.reviews.every((v) => v.dirty === undefined) &&
      w.guests.every((g) => g.visit?.dirty === undefined)
    );
  const nat = (n: number) => Number.isSafeInteger(n) && n >= 0;
  const ledger = w.finance?.totals;
  if (
    !s ||
    !ledger ||
    s.version !== 1 ||
    ![
      s.since,
      s.baseline,
      s.created,
      s.installed,
      s.disposed,
      s.recycled,
      s.trips,
    ].every(nat) ||
    s.since > w.time ||
    w.reviews.some((v) => v.dirty && (v.left <= s.since || s.created < 3)) ||
    (s.created < 3 && w.guests.some((g) => g.visit?.dirty)) ||
    s.created + s.baseline !== sales(w) ||
    !s.sites ||
    typeof s.sites !== "object" ||
    Array.isArray(s.sites) ||
    ledger.maintenance < price(s) ||
    ledger.construction < 32 * s.installed
  )
    return false;
  let bins = 0,
    total = s.disposed + s.recycled;
  for (const [key, d] of Object.entries(s.sites)) {
    const p = Number(key);
    if (
      !d ||
      String(p) !== key ||
      !nat(p) ||
      !shop(w, p) ||
      !nat(d.loose) ||
      !nat(d.sorted) ||
      typeof d.bin !== "boolean" ||
      d.sorted > (d.bin ? capacity : 0) ||
      (!d.bin && !d.loose)
    )
      return false;
    total += d.loose + d.sorted;
    bins += Number(d.bin);
  }
  if (
    bins > s.installed ||
    total > s.created ||
    s.trips > s.disposed + s.recycled ||
    s.trips * haul < s.disposed + s.recycled
  )
    return false;
  const has = (p: number) =>
    nat(p) && !!s.sites[p] && s.sites[p].loose + s.sites[p].sorted > 0;
  const k = s.staff;
  if (k === undefined)
    return total === s.created && !s.trips && s.priority === undefined;
  const access = (p: number) =>
    nat(p) && w.land[p] && crewWay(w.land[p].type);
  if (
    !k ||
    k.id !== -8 ||
    !access(k.p) ||
    ![k.hours, k.loose, k.sorted, k.work, k.rest].every(nat) ||
    k.hours + s.since > w.time ||
    ledger.wages < salary(s) ||
    typeof k.duty !== "boolean" ||
    !Array.isArray(k.path) ||
    k.path.length >= w.land.length ||
    !k.path.every(
      (p, i) => access(p) && links(w, i ? k.path[i - 1] : k.p).includes(p),
    ) ||
    !Number.isFinite(k.t) ||
    k.t < 0 ||
    k.t >= 1 ||
    (!k.path.length && k.t) ||
    k.rest > 40 ||
    k.work >= sweepTicks(w) ||
    (s.priority !== undefined && (!has(s.priority) || s.priority === k.job))
  )
    return false;
  const load = k.loose + k.sorted;
  if (
    total + load !== s.created ||
    load > haul ||
    (s.trips + Number(load > 0)) * sweepTicks(w) + k.work > k.hours
  )
    return false;
  if (k.job !== null)
    return (
      !k.rest &&
      !load &&
      has(k.job) &&
      (k.path.at(-1) ?? k.p) === k.job &&
      (!k.work || !k.path.length)
    );
  return (
    !k.work &&
    (load
      ? !k.rest && (k.path.at(-1) ?? k.p) === gate
      : !k.path.length && k.p === gate)
  );
}
