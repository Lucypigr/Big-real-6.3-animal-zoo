import { remaining } from "./enrichment.ts";
import { installed } from "./incidents.ts";
import { assigned } from "./workzones.ts";
import { crewRoute, crewWay } from "./staffRoad.ts";
import { allocate, openLedger } from "./finance.ts";
import { gate, keeperSpeed, links, move, x, z, type World } from "./world.ts";

export const shifts = ["全天", "早班", "晚班", "停班"] as const;
export const districts = ["全園", "西區", "東區"] as const;
export const priorities = [
  "緊急優先",
  "茶屋優先",
  "驛站優先",
  "禮品店優先",
] as const;
export const limit = 12;
type Mechanic = {
  backup?: true;
  covering?: true;
  covered?: number;
  paired?: true;
  spare?: true;
  since: number;
  shift: (typeof shifts)[number];
  staff: {
    id: -7 | -15;
    p: number;
    t: number;
    path: number[];
    job: number | null;
    work: number;
  };
  status: string;
  fatigue: number;
  morale: number;
  rest: number;
  course: number;
  trained: boolean;
  paid: number;
  hours: number;
  repairs: number;
};
export type Personnel = Mechanic & {
  version: 1;
  partner?: Mechanic;
  // Absent in 0.2.29 saves. Continue following the lead until split explicitly.
  partnerZone?: (typeof districts)[number];
  zone: (typeof districts)[number];
  priority: (typeof priorities)[number];
  queue: number[];
  fences?: Record<number, number>;
  wear: Record<number, number>;
  stock: number;
  refills: number;
  outsourced: number;
};
const site = (w: World, p: number) =>
  ["茶屋", "驛站", "禮品店"].includes(w.land[p]?.type) ||
  (w.land[p]?.type === "圍欄" && w.personnel?.fences?.[p] !== undefined);

export function inspectFence(w: World, p: number) {
  const a = w.personnel;
  if (
    !a ||
    !Number.isInteger(p) ||
    w.land[p]?.type !== "圍欄" ||
    w.watch?.sluice?.door === p
  )
    return "請選一般圍欄並先招募維護員";
  if (w.watch?.incident?.door === p) return "請先等保全返站";
  if (a.fences?.[p] !== undefined) {
    if (a.wear[p] || claimed(a, p)) return "請先完成檢修";
    delete a.fences[p];
    if (!Object.keys(a.fences).length) delete a.fences;
    return "";
  }
  if (!path(w, gate, p)) return "請在圍欄旁接通步道或員工道";
  (a.fences ??= {})[p] = w.time;
  return "";
}
export function fencePressure(w: World) {
  const a = w.personnel;
  if (!a?.fences || !w.animals.length) return 0;
  return Math.min(
    6,
    Object.keys(a.fences).reduce(
      (sum, key) =>
        sum +
        ((a.wear[+key] ?? 0) >= limit ? 3 : (a.wear[+key] ?? 0) >= 8 ? 1 : 0),
      0,
    ),
  );
}
function weatherFences(w: World, a: Personnel) {
  if (!a.fences) return;
  for (const [key, since] of Object.entries(a.fences)) {
    if (w.time <= since || (w.time - since) % 100) continue;
    const p = +key,
      adjacent = links(w, p);
    const stress =
      1 +
      Number(!!w.rainUntil && !installed(w, "圍欄")) +
      Number(w.animals.some((b) => adjacent.includes(b.p)));
    a.wear[p] = Math.min(limit, (a.wear[p] ?? 0) + stress);
  }
}
export const label = (w: World, p: number) =>
  (w.enrichment?.[p]?.kind ?? w.amenities?.sites[p]?.kind ?? w.land[p].type) +
  " (" +
  (x(p) + 1) +
  "," +
  (z(p) + 1) +
  ")";
export function closedForRepair(w: World, p: number) {
  return (w.personnel?.wear[p] ?? 0) >= limit;
}
export function usedFacility(w: World, p: number) {
  const a = w.personnel;
  if (a) a.wear[p] = Math.min(limit, (a.wear[p] ?? 0) + 1);
}
function pay(w: World, fee: number, kind: "maintenance" | "wages") {
  w.cash -= fee;
  w.spent += fee;
  allocate(w, kind, fee);
}
export function claimed(a: Personnel, p: number) {
  return a.staff.job === p || a.partner?.staff.job === p;
}
export function reserved(a: Personnel) {
  return (
    Number(a.staff.job !== null) +
    Number(a.partner?.staff.job != null) +
    Number(!!a.spare) +
    Number(!!a.partner?.spare)
  );
}
function mechanic(w: World, id: -7 | -15): Mechanic {
  return {
    since: w.time,
    shift: "全天",
    staff: { id, p: gate, t: 0, path: [], job: null, work: 0 },
    status: "入口待命",
    fatigue: 0,
    morale: 70,
    rest: 0,
    course: 0,
    trained: false,
    paid: 0,
    hours: 0,
    repairs: 0,
  };
}
export function recruitPartner(w: World) {
  const a = w.personnel;
  if (!a) return "請先招募維護員";
  if (a.partner) return "已有第二位維護員";
  if (w.cash < 90) return "招募需要 $90";
  pay(w, 90, "wages");
  a.partner = mechanic(w, -15);
  return "";
}
export function recruit(w: World) {
  if (w.personnel) return "已有維護員";
  if (w.cash < 90) return "招募需要 $90";
  openLedger(w);
  pay(w, 90, "wages");
  w.personnel = {
    version: 1,
    ...mechanic(w, -7),
    zone: "全園",
    priority: "緊急優先",
    queue: [],
    wear: {},
    stock: 3,
    refills: 0,
    outsourced: 0,
  };
  for (const p of w.retail?.sites ?? []) {
    const g = w.land[p].gift!;
    if (g.wear) w.personnel.wear[p] = g.wear;
    g.wear = 0;
  }
  return "";
}
export function working(w: World, member: Mechanic | undefined = w.personnel) {
  const s = member?.shift;
  return s === "全天" || s === (w.time % 600 < 300 ? "早班" : "晚班");
}
export function refill(w: World) {
  const a = w.personnel;
  if (!a) return "請先招募";
  if (a.stock > 3) return "倉儲上限 6 組";
  if (w.cash < 36) return "購料需要 $36";
  pay(w, 36, "maintenance");
  a.refills++;
  a.stock += 3;
  return "";
}
function home(a: Mechanic) {
  const k = a.staff;
  return k.p === gate && !k.path.length && k.job === null;
}
export function course(w: World, second = false) {
  const a = second ? w.personnel?.partner : w.personnel;
  if (!a) return "請先招募";
  if (a.trained || a.course) return "已安排培訓";
  if (!home(a) || a.rest || a.fatigue >= 300) return "請待返回入口並完成休息";
  if (w.cash < 90) return "培訓需要 $90";
  pay(w, 90, "wages");
  a.course = 100;
  return "";
}
export function requestBreak(w: World, second = false) {
  const a = second ? w.personnel?.partner : w.personnel;
  if (!a) return "請先招募";
  if (a.rest || a.course) return "已安排休息或培訓";
  a.rest = 60;
  return "";
}
function path(w: World, from: number, p: number) {
  const ends = links(w, p);
  return crewRoute(w, from, (n) => ends.includes(n));
}
// Derive demand from the toy itself. No wear mirror or stale queue on removal.
function wornToy(w: World, p: number) {
  const toy = w.enrichment?.[p];
  return !!toy?.autoRepair && remaining(toy) === 0;
}
export function toggleToyRepair(w: World, p: number) {
  const toy = w.enrichment?.[p];
  if (!toy) return "請先設置富化設施";
  if (!w.personnel) return "請至營運 → 員工與後勤 → 員工管理招募維護員";
  if (claimed(w.personnel,p)) return "工單執行中，完工後可取消";
  if (toy.autoRepair) delete toy.autoRepair;
  else toy.autoRepair = true;
  return "";
}
export function toyRepairStatus(w: World, p: number) {
  const team = w.personnel;
  if (!team || !w.enrichment?.[p]?.autoRepair) return "";
  if (claimed(team,p)) return team.staff.job === p ? "維護甲 · "+team.status : "維護乙 · "+team.partner!.status;
  if (!path(w,gate,p)) return "不通，請將步道或員工道接至相鄰格";
  const owners = [team,team.partner].filter((m): m is Mechanic =>
    !!m && assigned(w,m === team ? "維護員" : "維護乙",p));
  if (!owners.length) return "未納入工作區";
  if (!wornToy(w,p)) return "耐久歸零後自動派工";
  if (team.stock <= reserved(team)) return "無可用零件";
  if (!owners.some(m=>working(w,m)) && !canCover(w) && !canCover(w,true)) return "等待上班";
  return "待派工";
}
export function dispatch(w: World, p: number) {
  const a = w.personnel;
  if (w.watch?.incident?.door === p) return "破口由保全接手";
  if (!a || !site(w, p) || !a.wear[p]) return "目前不需檢修";
  if (a.queue.includes(p) || claimed(a, p)) return "已有工單";
  if (!path(w, gate, p)) return "入口不通，請接通步道";
  a.queue.push(p);
  return "";
}
export function outsource(w: World, p: number) {
  const a = w.personnel;
  if (w.watch?.incident?.door === p) return "破口由保全接手";
  if (!a || !site(w, p) || !a.wear[p]) return "目前不需檢修";
  if (claimed(a, p)) return "維護員已出發";
  if (!path(w, gate, p)) return "入口不通，請接通步道";
  if (w.cash < 40) return "外包需要 $40";
  pay(w, 40, "maintenance");
  a.outsourced++;
  clearWork(w, a, p);
  return "";
}
export function removeStation(w: World, p: number) {
  const a = w.personnel;
  if (!a) return;
  if (a.fences) {
    delete a.fences[p];
    if (!Object.keys(a.fences).length) delete a.fences;
  }
  clearWork(w, a, p);
}
export function sealFence(w: World) {
  const e = w.watch?.incident;
  if (e?.stage === "檢修" && w.personnel?.fences?.[e.door] !== undefined)
    clearWork(w, w.personnel, e.door);
}
function clearWork(w: World, a: Personnel, p: number) {
  const toy = w.enrichment?.[p];
  if (toy && wornToy(w,p)) toy.serviced = toy.uses;
  if (a.fences?.[p] !== undefined) a.fences[p] = w.time;
  delete a.wear[p];
  a.queue = a.queue.filter((n) => n !== p);
}
export function inUse(w: World, p: number) {
  return [w.personnel?.staff, w.personnel?.partner?.staff].some(
    (k) => !!k && (k.p === p || k.path.includes(p) || k.job === p),
  );
}
export function toggleBackup(w: World, second = false) {
  const team = w.personnel;
  if (!team?.partner) return "請先增聘維護乙";
  const member = second ? team.partner : team;
  if (member.backup) delete member.backup;
  else member.backup = true;
  return "";
}
// Coverage expands the automatic service area only. It never calls an
// off-duty worker back, changes an explicit order or transfers a live job.
export function canCover(w: World, second = false) {
  const team = w.personnel;
  if (!team?.partner) return false;
  const member = second ? team.partner : team;
  const other = second ? team : team.partner;
  return !!member.backup && working(w, member) && !member.rest &&
    !member.course && member.fatigue < 300 &&
    (!working(w, other) || !!other.rest || !!other.course || other.fatigue >= 300);
}
function acceptJob(w: World, team: Personnel, member: Mechanic, p: number, way: number[]) {
  const second = member !== team;
  if (!team.queue.includes(p) && canCover(w, second) &&
      !assigned(w, second ? "維護乙" : "維護員", p))
    member.covering = true;
  member.staff.job = p;
  member.staff.path = way;
  team.queue = team.queue.filter(n => n !== p);
}
export function candidates(w: World, second = false) {
  const a = w.personnel!;
  const score = (p: number) =>
    (closedForRepair(w, p) ? 100 : 0) +
    (a.priority.startsWith(w.land[p].type) ? 20 : 0) +
    (a.wear[p] ?? 8);
  const cover = canCover(w, second);
  const own = (p: number) => assigned(w, second ? "維護乙" : "維護員", p);
  const automatic = Object.keys(a.wear)
    .map(Number)
    .filter(
      (p) =>
        w.watch?.incident?.door !== p &&
        a.wear[p] >= 8 &&
        (own(p) || (cover && assigned(w, second ? "維護員" : "維護乙", p))) &&
        !claimed(a, p) &&
        !a.queue.includes(p),
    );
  if (w.enrichment) {
    for (const key of Object.keys(w.enrichment)) {
      const p = Number(key);
      if (wornToy(w,p) && !claimed(a,p) &&
          (own(p) || (cover && assigned(w, second ? "維護員" : "維護乙", p))))
        automatic.push(p);
    }
  }
  return [
    ...a.queue,
    ...automatic.sort(
      (p, q) =>
        score(q) - score(p) ||
        (cover ? Number(own(q)) - Number(own(p)) : 0) ||
        Math.abs(x(p) - 7) + z(p) - Math.abs(x(q) - 7) - z(q) ||
        p - q,
    ),
  ];
}
export function workTime(a: Mechanic) {
  return (a.trained ? 10 : 20) + (a.morale < 40 ? 10 : 0);
}
// A shift change stops new assignments. Trips already in progress, including
// the return walk, remain paid, so switching shifts cannot erase labour.
export function personnelTick(w: World) {
  const team = w.personnel!;
  weatherFences(w, team);
  // Allocate first orders before packing extra parts so both shifts can depart.
  const lead = team.paired && home(team);
  const other = team.partner?.paired && home(team.partner);
  workTick(w, team, team);
  if (team.partner) workTick(w, team, team.partner);
  function pack(m: Mechanic) {
    if (
      m.staff.job !== null &&
      team.stock > reserved(team) &&
      candidates(w, m !== team).some((p) => path(w, gate, p))
    )
      m.spare = true;
  }
  if (lead) pack(team);
  if (other && team.partner) pack(team.partner);
}
function workTick(w: World, team: Personnel, a: Mechanic) {
  const k = a.staff;
  const atBase = home(a),
    duty = working(w, a);
  if (duty || !atBase) {
    if (++a.hours % 100 === 0) {
      pay(w, 16, "wages");
      a.paid += 16;
    }
  }
  if (atBase) {
    if (a.fatigue >= 300 && !a.rest) a.rest = 60;
    if (a.rest) {
      if (--a.rest === 0) {
        a.fatigue = 0;
        a.morale = Math.min(100, a.morale + 20);
      }
      a.status = "入口休息";
      return;
    }
    if (!duty) {
      a.fatigue = Math.max(0, a.fatigue - 2);
      a.status = "下班";
      return;
    }
    if (a.course) {
      if (--a.course === 0) a.trained = true;
      a.status = a.course ? "培訓中" : "培訓完成";
      return;
    }
    if (!team.queue.length && w.time % 10 !== 0) return;
    const jobs = candidates(w, k.id === -15);
    a.status = "入口待命";
    if (!jobs.length) return;
    if (team.stock <= reserved(team)) {
      a.status = "缺零件，請補充";
      return;
    }
    // Keep the highest priority order moving without leaving a specialist idle.
    // Both start at the same gate. Explicit orders always retain their sequence.
    const partner = team.partner;
    if (
      a === team &&
      partner &&
      team.partnerZone !== undefined &&
      !team.queue.length &&
      team.stock >= 2 &&
      jobs.length >= 2 &&
      home(partner) &&
      working(w, partner) &&
      !partner.rest &&
      !partner.course &&
      partner.fatigue < 300 &&
      !assigned(w, "維護乙", jobs[1]) &&
      candidates(w, true)[0] === jobs[0] &&
      path(w, gate, jobs[0])
    ) {
      [jobs[0], jobs[1]] = [jobs[1], jobs[0]];
    }
    for (const p of jobs) {
      const way = path(w, k.p, p);
      if (!way) continue;
      acceptJob(w, team, a, p, way);
      break;
    }
    if (k.job === null) {
      a.status = "無法抵達，請接通步道";
      return;
    }
  }
  a.fatigue++;
  if (a.fatigue % 100 === 0) a.morale = Math.max(0, a.morale - 10);
  if (k.path.length) {
    a.status = k.job === null ? "返回入口" : "前往檢修";
    move(k, keeperSpeed);
    if (home(a)) delete a.spare;
    return;
  }
  if (k.job === null) {
    k.path = crewRoute(w, k.p, (n) => n === gate) ?? [];
    a.status = "返回入口";
    return;
  }
  a.status = "檢修中";
  if (++k.work >= workTime(a)) {
    a.repairs++;
    if (a.covering) {
      a.covered = (a.covered ?? 0) + 1;
      delete a.covering;
    }
    team.stock--;
    clearWork(w, team, k.job);
    k.work = 0;
    k.job = null;
    k.path = crewRoute(w, k.p, (n) => n === gate) ?? [];
    a.status = "檢修完成";
    // Choose again on site: orders may have been claimed or removed en route.
    if (a.spare && a.paired && duty && !a.rest && a.fatigue < 300) {
      for (const p of candidates(w, a !== team)) {
        const next = path(w, k.p, p);
        if (!next) continue;
        delete a.spare;
        acceptJob(w, team, a, p, next);
        a.status = "連站檢修";
        return;
      }
    }
    if (home(a)) delete a.spare;
  }
}
export function validPersonnel(w: World) {
  const a = w.personnel;
  if (a === undefined) return true;
  const nat = (n: number) => Number.isSafeInteger(n) && n >= 0;
  const totals = w.finance?.totals;
  if (
    !a ||
    a.version !== 1 ||
    !totals ||
    !districts.includes(a.zone) ||
    (a.partnerZone !== undefined &&
      (!a.partner || !districts.includes(a.partnerZone))) ||
    !priorities.includes(a.priority) ||
    ![a.stock, a.refills, a.outsourced].every(nat) ||
    a.stock > 6 ||
    (a.partner !== undefined && (!a.partner || a.partner.since < a.since)) ||
    totals.maintenance < 36 * a.refills + 40 * a.outsourced ||
    !a.wear ||
    typeof a.wear !== "object" ||
    Array.isArray(a.wear) ||
    !Array.isArray(a.queue) ||
    a.queue.length > w.land.length ||
    new Set(a.queue).size !== a.queue.length
  )
    return false;
  if (a.fences !== undefined) {
    if (!a.fences || typeof a.fences !== "object" || Array.isArray(a.fences))
      return false;
    for (const [key, start] of Object.entries(a.fences)) {
      const p = Number(key);
      if (
        !nat(p) ||
        String(p) !== key ||
        w.land[p]?.type !== "圍欄" ||
        w.watch?.sluice?.door === p ||
        !nat(start) ||
        start < a.since ||
        start > w.time
      )
        return false;
      const periods = Math.floor((w.time - start) / 100);
      const wear = a.wear[p] ?? 0;
      if (wear < Math.min(limit, periods) || wear > periods * 3) return false;
    }
  }
  const clinic=w.vet?.clinic;
  for (const [key, n] of Object.entries(a.wear)) {
    const p = Number(key),
      c = w.land[p];
    if (
      !nat(p) ||
      String(p) !== key ||
      !site(w, p) ||
      !nat(n) ||
      !n ||
      n > limit ||
      (c.type !== "圍欄" &&
        n >
          (c.gift
            ? c.gift.cards + c.gift.carvings
            : c.type === "茶屋"
              ? (c.cups ?? 0)
              : (c.rested ?? 0) + (c.amenityUses ?? 0) + (c.priorClinicUses ?? 0) +
                (clinic?.site===p ? clinic.loads+(clinic.hatch?.uses??0)+(clinic.bench?.uses??0) : 0)))
    )
      return false;
  }
  const workers = a.partner ? [a, a.partner] : [a];
  let wages = 0,
    completed = 0;
  for (const [i, m] of workers.entries()) {
    if (
      (m.backup !== undefined && (m.backup !== true || !a.partner)) ||
      (m.covering !== undefined && (m.covering !== true || !a.partner || m.staff?.job == null)) ||
      (m.covered !== undefined && (!a.partner || !nat(m.covered) || !m.covered || m.covered > m.repairs)) ||
      (m.paired !== undefined && m.paired !== true) ||
      (m.spare !== undefined &&
        (m.spare !== true ||
          !m.staff ||
          !Array.isArray(m.staff.path) ||
          home(m))) ||
      !shifts.includes(m.shift) ||
      typeof m.status !== "string" ||
      m.status.length > 40 ||
      typeof m.trained !== "boolean" ||
      ![
        m.since,
        m.hours,
        m.rest,
        m.course,
        m.fatigue,
        m.morale,
        m.paid,
        m.repairs,
      ].every(nat) ||
      m.since + m.hours > w.time ||
      m.fatigue > m.hours ||
      m.hours <
        (m.trained ? 100 : m.course ? 100 - m.course : 0) +
          m.repairs * (m.trained ? 10 : 20) ||
      m.morale > 100 ||
      m.rest > 60 ||
      m.course > 100 ||
      m.paid !== 16 * Math.floor(m.hours / 100)
    )
      return false;
    wages += 90 + m.paid + (m.course || m.trained ? 90 : 0);
    completed += m.repairs;
    if (!validTrip(m, i === 0 ? -7 : -15)) return false;
  }
  return (
    totals.wages >= wages &&
    a.stock + completed === 3 + 3 * a.refills &&
    reserved(a) <= a.stock &&
    (a.staff.job === null || a.staff.job !== a.partner?.staff.job)
  );

  function validTrip(m: Mechanic, id: number) {
    const a = w.personnel!;
    const k = m.staff;

    const valid = (p: number) =>
      nat(p) && site(w, p) && !!a.wear[p] && p !== w.watch?.incident?.door;
    const accessible = (p: number) =>
      nat(p) && !!w.land[p] && crewWay(w.land[p].type);
    if (
      !k ||
      k.id !== id ||
      !accessible(k.p) ||
      !Number.isFinite(k.t) ||
      k.t < 0 ||
      k.t >= 1 ||
      !Array.isArray(k.path) ||
      k.path.length >= w.land.length ||
      (!k.path.length && k.t > 0) ||
      !k.path.every(
        (p, i) =>
          accessible(p) && links(w, i ? k.path[i - 1] : k.p).includes(p),
      ) ||
      !a.queue.every((p) => valid(p) && p !== k.job) ||
      !nat(k.work) ||
      k.work >= workTime(m) ||
      (m.course && (m.trained || m.rest || m.fatigue >= 300 || !home(m))) ||
      !crewRoute(w, k.p, (p) => p === gate)
    )
      return false;
    const end = k.path.at(-1) ?? k.p;
    if (k.job === null) return !k.work && end === gate;
    return (
      !!a.stock &&
      (valid(k.job) || (nat(k.job) && wornToy(w,k.job))) &&
      (!k.work || !k.path.length) &&
      links(w, k.job).includes(end)
    );
  }
}
