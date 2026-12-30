import { catalog, type Species } from "./fauna.ts";
import { dayTicks } from "./finance.ts";
import { remit } from "./federation.ts";
import type { World } from "./world.ts";

export const policies = ["平衡", "救護增援", "考察增援"] as const;
export type Policy = (typeof policies)[number];
export type Grant = {
  to: number;
  floor: 500 | 1500;
  paid: number;
  last?: number;
};
export type Pledge = {
  species: Species;
  to: number;
  sent: number;
  accepted: number;
  finished?: number;
};
export function setPolicy(w: World, p: Policy) {
  if (!w.district || !policies.includes(p)) return "需要有效的聯營園區";
  if (p === "平衡") delete w.district.policy;
  else w.district.policy = p;
  return "";
}
export function premium(w: World, task: string) {
  const policy = w.district?.policy;
  const field = ["發掘", "考證", "培育"].includes(task);
  return field ? policy === "考察增援" : policy === "救護增援";
}
export function grant(w: World, to: World, floor: 500 | 1500) {
  if (
    !w.district ||
    !to.district ||
    !w.peers?.includes(to) ||
    ![500, 1500].includes(floor)
  )
    return "請選擇分園和保留額";
  const old = w.district.grant;
  w.district.grant = {
    to: to.district.id,
    floor,
    paid: old?.to === to.district.id ? old.paid : 0,
  };
  if (old?.to === to.district.id && old.last !== undefined)
    w.district.grant.last = old.last;
  return "";
}
function grantDelay(w: World, to: World) {
  const g = w.district?.grant;
  if (!g || g.to !== to.district?.id) return "未指定";
  if (w.finance?.loan) return "借款尚未清償";
  if (w.cash < g.floor + 500) return "低於自留額";
  if (to.cash >= 500) return "對方資金充足";
  return "";
}
export function status(w: World, to: World) {
  return grantDelay(w, to) || "日結待撥";
}
// Only the active park's clock advances. The recipient gets one ledger entry,
// never an invented visit, operating expense, or off-screen simulation step.
export function grantTick(w: World) {
  const g = w.district?.grant;
  if (!g || !w.time || w.time % dayTicks || g.last === w.time) return;
  const to = w.peers?.find((p) => p.district?.id === g.to);
  if (!to || grantDelay(w, to) || remit(w, to, "資金")) return;
  g.paid += 500;
  g.last = w.time;
}
export function completePledge(w: World, origin: number, n: Species) {
  const source = w.peers?.find((p) => p.district?.id === origin),
    d = w.district;
  const pledge = source?.district?.pledges?.find(
    (r) => r.to === d?.id && r.species === n && r.finished === undefined,
  );
  if (!d || !w.institute || !source?.institute || !pledge) return false;
  pledge.finished = w.time;
  // Split the normal two points, using the same reciprocal conservation
  // counters as a manual transfer. This must occur before clearing the case.
  source.institute.points++;
  source.district!.pointsIn++;
  d.pointsOut++;
  source.institute.last = n + " · 聯合保育完成，分得 1 點";
  return true;
}
const nat = (n: number) => Number.isSafeInteger(n) && n >= 0;
export function validAlliance(all: World[]) {
  const byId = (id: number) => all.find((p) => p.district?.id === id);
  for (const w of all) {
    const d = w.district;
    const source = w.institute?.current?.sponsor;
    if (!d && source !== undefined) return false;
    for (const [topic, id] of Object.entries(w.research?.queueSources ?? {})) {
      const origin = byId(id);
      if (!d || origin === w || !origin?.research?.completed.some(
        r => r.topic === topic && r.source === undefined
      )) return false;
    }
    const records = w.research?.completed ?? [];
    for (const a of [
      ...records,
      ...(w.research?.current ? [w.research.current] : []),
    ]) {
      if (a.source === undefined) continue;
      const origin = byId(a.source);
      if (
        !d ||
        !origin ||
        origin === w ||
        !origin.research?.completed.some(
          (n) =>
            n.source === undefined &&
            n.topic === a.topic &&
            n.sample === a.sample,
        )
      )
        return false;
    }
    if (!d) continue;
    if (d.policy !== undefined && !policies.includes(d.policy)) return false;
    const g = d.grant;
    if (
      g !== undefined &&
      (!g ||
        !nat(g.to) ||
        g.to === d.id ||
        !byId(g.to) ||
        ![500, 1500].includes(g.floor) ||
        !nat(g.paid) ||
        g.paid % 500 ||
        g.paid > (w.finance?.totals.sent ?? 0) ||
        (g.last !== undefined
          ? !g.paid ||
            !nat(g.last) ||
            g.last === 0 ||
            g.last > w.time ||
            g.paid > (g.last / dayTicks) * 500 ||
            g.last % dayTicks !== 0
          : g.paid !== 0))
    )
      return false;
    if (source !== undefined) {
      const pledges = byId(source)?.district?.pledges;
      const c = w.institute!.current!;
      if (
        !nat(source) ||
        !["待檢疫", "檢疫", "康復", "待治療", "可安置"].includes(c.phase) ||
        !Array.isArray(pledges) ||
        !pledges.some(
          (r) =>
            r?.to === d.id &&
            r.species === c.species &&
            r.finished === undefined,
        )
      )
        return false;
    }
    if (d.pledges !== undefined) {
      if (
        !Array.isArray(d.pledges) ||
        !w.institute ||
        d.pledges.length > Object.keys(catalog).length ||
        d.pledges.length > d.workOut ||
        d.pledges.length * 130 > (w.finance?.totals.research ?? 0)
      )
        return false;
      const species = new Set();
      let awarded = 0;
      for (const p of d.pledges) {
        if (
          !p ||
          !nat(p.to) ||
          p.to === d.id ||
          !Object.hasOwn(catalog, p.species) ||
          species.has(p.species) ||
          !nat(p.sent) ||
          p.sent > w.time ||
          !nat(p.accepted)
        )
          return false;
        const receiver = byId(p.to);
        if (!receiver?.institute || p.accepted > receiver.time) return false;
        species.add(p.species);
        const c = receiver.institute.current;
        if (p.finished === undefined) {
          if (c?.sponsor !== d.id || c.species !== p.species) return false;
        } else {
          awarded++;
          if (
            !nat(p.finished) ||
            p.finished <= p.accepted ||
            p.finished > receiver.time
          )
            return false;
        }
      }
      if (awarded > d.pointsIn) return false;
    }
    const fulfilled = all
      .flatMap((p) => p.district?.pledges ?? [])
      .filter((p) => p?.to === d.id && p.finished !== undefined);
    if (fulfilled.length > d.pointsOut) return false;
    for (const n of new Set(fulfilled.map((p) => p.species))) {
      const count = fulfilled.filter((p) => p.species === n).length;
      if (
        count > (w.institute?.cases.find((a) => a.species === n)?.restored ?? 0)
      )
        return false;
    }
  }
  return true;
}
