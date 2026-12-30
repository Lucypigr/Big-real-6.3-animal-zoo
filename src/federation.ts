import { observe } from "./trends.ts";
import type { World, Species } from "./world.ts";
import { regions } from "./expedition.ts";
import { newPark } from "./regions.ts";
import { allocate, openLedger } from "./finance.ts";
import {
  validAlliance,
  type Policy,
  type Grant,
  type Pledge,
} from "./alliance.ts";
import { extinct, removeWaiting } from "./institute.ts";

export type District = {
  departures?: import("./passport.ts").Departure[];
  id: number;
  region: number;
  seed: number;
  pointsIn: number;
  pointsOut: number;
  workIn: number;
  workOut: number;
  policy?: Policy;
  grant?: Grant;
  pledges?: Pledge[];
};
function district(id: number, region: number, seed: number): District {
  return { id, region, seed, pointsIn: 0, pointsOut: 0, workIn: 0, workOut: 0 };
}
export const title = (w: World) =>
  w.district?.id
    ? "分園 " + w.district.id + " · " + regions[w.district.region]
    : "霧溪谷本園";
export function found(w: World, region: number) {
  if (w.expedition) return "任務與沙盒資產獨立，請從一般園區開設分園";
  const all = [w, ...(w.peers ?? [])];
  if (all.length >= 4) return "本組已有四園";
  if (
    !Number.isInteger(region) ||
    !regions[region] ||
    all.some((p) => p.district?.region === region)
  )
    return "請選擇未開發區域";
  if (w.cash < 1200) return "開辦費不足";
  const next = newPark(
    "沙盒",
    0,
    region,
    (w.seed + region * 991 + all.length) >>> 0,
  );
  delete next.expedition;
  next.district = district(all.length, region, next.seed);
  w.district ??= district(0, -1, w.seed >>> 0);
  openLedger(w);
  w.cash -= 1200;
  w.spent += 1200;
  allocate(w, "construction", 1200);
  if (w.trends) observe(next);
  (w.peers ??= []).push(next);
  return "";
}
export function visit(w: World, id: number) {
  const at = w.peers?.findIndex((p) => p.district?.id === id);
  if (at === undefined || at < 0) return;
  const old = structuredClone(w);
  const peers = old.peers!;
  delete old.peers;
  const [next] = peers.splice(at, 1, old);
  next.peers = peers.sort((a, b) => a.district!.id - b.district!.id);
  return next;
}
export function remit(
  w: World,
  to: World,
  kind: "資金" | "保育點" | "轉運" | "聯合保育",
) {
  if (!w.peers?.includes(to) || !w.district || !to.district) return "查無分園";
  if (kind === "資金") {
    if (w.finance?.loan || w.cash < 570) return "請先清償借款並保留 $70 補貨金";
    openLedger(w).totals.sent += 500;
    openLedger(to).totals.received += 500;
    w.cash -= 500;
    to.cash += 500;
    return "";
  }
  const a = w.institute,
    b = to.institute;
  if (!a || !b) return "兩園均需設立研究站";
  if (kind === "保育點") {
    if (!a.points) return "保育點不足";
    a.points--;
    b.points++;
    w.district.pointsOut++;
    to.district.pointsIn++;
    return "";
  }
  if(a.escort || b.escort)return "請等護送專員返站";
  const c = a.current;
  if (c?.phase !== "可安置" || b.current) return "來源需完成檢疫，接收站須空置";
  if (c.sponsor !== undefined) return "委託保育個體不可再轉運";
  const joint = kind === "聯合保育",
    fee = joint ? 130 : 100;
  if (joint && w.district.pledges?.some((p) => p.species === c.species))
    return "本園已委託此物種，每種限一次";
  if (w.cash < fee) return "轉運費不足";
  if (joint) {
    (w.district.pledges ??= []).push({
      species: c.species,
      to: to.district.id,
      sent: w.time,
      accepted: to.time,
    });
    openLedger(w);
  }
  w.cash -= fee;
  w.spent += fee;
  allocate(w, "research", fee);
  // Carry the work already done before quarantine without inventing local rolls.
  const effort = extinct(c.species) ? 3 : 1;
  w.district.workOut += effort;
  to.district.workIn += effort;
  if (b.waiting?.includes(c.species)) removeWaiting(b, c.species);
  b.current = {
    species: c.species,
    phase: "待檢疫",
    attempt: b.attempts,
    ...(joint ? { sponsor: w.district.id } : {}),
    careful: false,
  };
  a.last = c.species + " → " + title(to);
  b.last = c.species + " 來自 " + title(w) + " · 請重新檢疫";
  delete a.current;
  return "";
}
export function shared(w: World, n: Species) {
  return (
    w.peers?.some((p) =>
      p.institute?.cases.some(
        (r) => r.species === n && (r.admitted || r.restored),
      ),
    ) ?? false
  );
}
export function validGroup(w: World) {
  const all = [w, ...(w.peers ?? [])];
  const valid = (n: number) => Number.isSafeInteger(n) && n >= 0 && n <= 1e9;
  let money = 0,
    points = 0,
    work = 0;
  const ids = new Set(),
    maps = new Set();
  for (const p of all) {
    const t = p.finance?.totals,
      d = p.district;
    if (all.length === 1)
      return d === undefined && !t?.received && !t?.sent && validAlliance(all);
    if (
      !d ||
      p.expedition ||
      !valid(d.id) ||
      !Number.isInteger(d.seed) ||
      d.seed < 0 ||
      d.seed > 0xffffffff ||
      d.id >= all.length ||
      ids.has(d.id) ||
      maps.has(d.region) ||
      (d.id === 0 ? d.region !== -1 : !valid(d.region) || !regions[d.region]) ||
      ![d.pointsIn, d.pointsOut, d.workIn, d.workOut].every(valid) ||
      (!p.institute && (d.pointsIn || d.pointsOut || d.workIn || d.workOut))
    )
      return false;
    ids.add(d.id);
    maps.add(d.region);
    money += (t?.received ?? 0) - (t?.sent ?? 0);
    points += d.pointsIn - d.pointsOut;
    work += d.workIn - d.workOut;
  }
  return money === 0 && points === 0 && work === 0 && validAlliance(all);
}
