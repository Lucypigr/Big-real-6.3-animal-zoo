import { equipment, escortPace, handover } from "./escortVehicle.ts";
import { crewWay as road } from "./staffRoad.ts";
import {
  edit,
  catalog,
  gate,
  links,
  route,
  type Species,
  type World,
} from "./world.ts";
import { assess } from "./welfare.ts";
import { recordAdmission } from "./institute.ts";

// Validate on a copy. The institute already paid the acquisition costs.
// A failed placement must consume neither a case nor an ID.
export function receive(w: World, p: number) {
  if (w.institute?.escort) return "請等護送專員返站";
  return admission(w, p, true);
}
function admission(w: World, p: number, commit: boolean) {
  const station = w.institute,
    c = station?.current;
  if (!station || !c || c.phase !== "可安置") return "請先完成檢疫";
  if (c.sponsor !== undefined) return "聯合保育個體僅能放歸或轉送保護區";
  if (w.animals.length >= w.land.length) return "園區已滿";
  const draft = structuredClone(w);
  // The arriving animal replaces its own reservation in this admission probe.
  if(draft.institute?.escort) delete draft.institute.escort;
  draft.cash = Math.max(0, w.cash) + catalog[c.species].cost;
  const reason = edit(draft, p, c.species, true);
  if (reason) return reason;
  const a = draft.animals.at(-1)!;
  const report = assess(draft, a);
  if (report.boundary.length) return "請先封閉棲地，避免通往園界";
  if (!report.info.stock || !report.info.water)
    return "請先接通有庫存的食臺與飲水點";
  if (report.space < report.reserved)
    return "成年及繁育需預留 " + report.reserved + " 格";
  const problem = report.rows.find(
    ([label, , ok]) => !ok && label !== "同種同伴",
  );
  if (problem) return "請改善" + problem[0] + " · " + problem[1];
  if (!commit) return "";
  w.animals.push(a);
  w.next = draft.next;
  recordAdmission(station, c.species, a.id);
  return "";
}

export type Escort = {
  id: -17;
  cargo?: Species;
  p: number;
  path: number[];
  t: number;
  work: number;
  job: number | null;
  target: number;
  attempt: number;
  delivered: boolean;
};
function home(w: World, p: number) {
  return route(w, p, true, (q) => q === gate, road);
}
export function escortExit(w: World) {
  const e = w.institute?.escort;
  return !e || !!home(w, e.p);
}
// The handover takes place on the staff side. Never walk through an enclosure
// or select a gate across an impassable height difference.
function doors(w: World, target: number) {
  const plots = new Set([target]),
    ends = new Set<number>();
  for (const p of plots)
    for (const q of links(w, p)) {
      const kind = w.land[q].type;
      if (kind === "工作門") ends.add(q);
      if (kind === "草地" || kind === "池塘" || kind === "食臺") plots.add(q);
    }
  return ends;
}
function approach(w: World, p: number, ends: Set<number>) {
  return route(w, p, true, (q) => links(w, q).some((n) => ends.has(n)), road);
}
export function dispatch(w: World, p: number) {
  const s = w.institute;
  if (!s?.current) return "請先完成檢疫";
  if (s.escort) return "請等護送專員返站";
  if (w.watch?.incident) return "安全警報中";
  const reason = admission(w, p, false);
  if (reason) return reason;
  const ends = doors(w, p),
    path = approach(w, gate, ends);
  if (!path) return "請從入口接步道、棧橋或員工道至棲地工作門";
  const end = path.at(-1) ?? gate;
  s.escort = {
    id: -17,
    cargo: s.current.species,
    p: gate,
    path: [],
    t: 0,
    work: 0,
    target: p,
    attempt: s.current.attempt,
    job: links(w, end).find((q) => ends.has(q))!,
    delivered: false,
  };
  return "";
}
export function recallEscort(w: World, reason = "已召回") {
  const s = w.institute,
    e = s?.escort;
  if (!s || !e || e.job === null) return "沒有在途護送";
  e.job = null;
  e.work = 0;
  s.last = reason + " · 返站後可重新安置";
  return "";
}
export function escortStatus(w: World) {
  const e = w.institute?.escort;
  if (!e) return "";
  if (e.job === null)
    return e.delivered
      ? "安置完成 · 專員返站"
      : "已召回 · " + w.institute!.last;
  return (
    equipment(e) +
    "護送" +
    w.institute!.current!.species +
    " · " +
    (e.work >= handover[equipment(e)]
      ? "等候安置格"
      : e.work
        ? "門外交接 " + e.work + "/" + handover[equipment(e)]
        : "前往工作門")
  );
}
export function escortTick(w: World) {
  const e = w.institute!.escort!;
  if (e.job !== null && w.watch?.incident) recallEscort(w, "安全警報");
  if (!e.t) {
    if (e.job === null && e.p === gate) {
      delete w.institute!.escort;
      return;
    }
    if (e.job !== null) {
      const ends = doors(w, e.target);
      const path = approach(w, e.p, ends);
      if (!path) {
        recallEscort(w, "工作門或道路中斷");
        return;
      }
      if (!path.length) {
        const door = links(w, e.p).find((q) => ends.has(q))!;
        if (e.job !== door) e.work = 0;
        e.job = door;
        const required = handover[equipment(e)];
        if (++e.work < required || e.work % 10) return;
        const error = admission(w, e.target, true);
        if (
          e.work < required + 100 &&
          (error === "請選空曠棲地" || error.endsWith("正在通行")) &&
          ["草地", "池塘"].includes(w.land[e.target].type)
        )
          return;
        if (error) {
          recallEscort(w, error);
          return;
        }
        e.delivered = true;
        e.job = null;
        e.work = 0;
        return;
      }
      e.work = 0;
      e.path = [path[0]];
      e.job = links(w, path.at(-1)!).find((q) => ends.has(q))!;
    } else e.path = [home(w, e.p)![0]];
  }
  e.t += escortPace(e);
  if (e.t >= 1) {
    e.p = e.path.shift()!;
    e.t = 0;
  }
}
export function validEscort(w: World) {
  const e = w.institute?.escort,
    c = w.institute?.current;
  if (e === undefined) return true;
  const cell = (p: number) => Number.isInteger(p) && !!w.land[p];
  if (
    !e ||
    e.id !== -17 ||
    (e.cargo !== undefined &&
      (typeof e.cargo !== "string" || !Object.hasOwn(catalog, e.cargo))) ||
    !cell(e.p) ||
    !road(w.land[e.p].type) ||
    !cell(e.target) ||
    !Number.isSafeInteger(e.attempt) ||
    e.attempt < 1 ||
    e.attempt > w.institute!.attempts ||
    typeof e.delivered !== "boolean" ||
    !Number.isFinite(e.t) ||
    e.t < 0 ||
    e.t >= 1 ||
    !Array.isArray(e.path) ||
    e.path.length !== Number(e.t > 0) ||
    (e.t &&
      (!links(w, e.p).includes(e.path[0]) || !road(w.land[e.path[0]].type))) ||
    !Number.isInteger(e.work) ||
    e.work < 0 ||
    e.work >= handover[equipment(e)] + 100 ||
    !escortExit(w)
  )
    return false;
  if (e.delivered)
    return (
      e.job === null &&
      !e.work &&
      c?.attempt !== e.attempt &&
      w.institute!.cases.some(
        (n) => (!e.cargo || n.species === e.cargo) && n.admitted > 0,
      )
    );
  if (
    c?.phase !== "可安置" ||
    c.sponsor !== undefined ||
    (e.cargo !== undefined && e.cargo !== c.species) ||
    c.attempt !== e.attempt
  )
    return false;
  if (e.job === null) return !e.work;
  return cell(e.job) && (!e.work || (!e.t && links(w, e.p).includes(e.job)));
}
