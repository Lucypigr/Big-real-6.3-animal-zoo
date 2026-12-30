import { rigContract } from "./fauna.ts";
import {
  gate,
  route,
  catalog,
  sightings,
  type Species,
  type World,
} from "./world.ts";
import { supplied } from "./utilities.ts";
import { allocate } from "./finance.ts";
import { extinct } from "./institute.ts";

type Guest = World["guests"][number];
export const themes = [
  "物種比較",
  "水陸空",
  "古今對照",
  "相似體型辨識",
] as const;
type Theme = (typeof themes)[number];
export const courseMiss = {
  closed: "途中停課。下次可先暫緩發冊，等在途遊客結業。",
  evacuation: "安全撤離。解除警報後再迎客。",
  power: "研究站斷電。請檢查供電。",
  mismatch: "第二站目擊不符主題。請核對兩站物種或改線。",
  empty: "第二站未完成觀察。請檢查視野與排隊情況。",
  diverted: "遊客途中改道或離開。請檢查步道與終點容量。",
};
export type Course = {
  hold?: boolean;
  lastMiss?: keyof typeof courseMiss;
  from: number;
  to: number;
  theme: Theme;
  active: boolean;
  started: number;
  printed: number;
  available: number;
  roster: number[];
  completed: number;
  missed: number;
  last?: [Species, Species];
};
export function contrast(theme: Theme, a: Species, b: Species) {
  return (
    a !== b &&
    (theme === "水陸空"
      ? catalog[a].domain !== catalog[b].domain
      : theme === "古今對照"
        ? extinct(a) !== extinct(b)
        : theme === "相似體型辨識"
          ? rigContract(catalog[a].asset).family ===
            rigContract(catalog[b].asset).family
          : true)
  );
}
export function planError(w: World, from: number, to: number) {
  if (!w.institute) return "請先設置研究站";
  if (
    !Number.isInteger(from) ||
    !Number.isInteger(to) ||
    from === to ||
    [from, to].some((i) => w.land[i]?.type !== "觀景臺")
  )
    return "請指定兩座不同的觀景臺";
  if (
    !route(w, gate, false, (p) => p === from) ||
    !route(w, from, false, (p) => p === to)
  )
    return "請接通入口和兩座觀景臺";
  if (!supplied(w, gate)) return "研究站斷電，請檢查水電管網";
  return "";
}
// Called on request, not every frame. A suggestion never spends books or
// overrides the species a visitor actually sees at either stop.
export function findCourse(w: World, theme: Theme) {
  const decks = w.land.flatMap((c, p) => {
    if (c.type !== "觀景臺") return [];
    const seen = sightings(w, p);
    if (!seen.length) return [];
    const walk = route(w, gate, false, (d) => d === p);
    return walk ? [{ p, seen, steps: walk.length }] : [];
  });
  let best:
    | { from: number; to: number; pair: [Species, Species]; steps: number }
    | undefined;
  for (const a of decks)
    for (const b of decks) {
      if (a.p === b.p || (best && a.steps >= best.steps)) continue;
      const first = a.seen.find((n) =>
        b.seen.some((m) => contrast(theme, n, m)),
      );
      if (!first) continue;
      const second = b.seen.find((m) => contrast(theme, first, m))!;
      const between = route(w, a.p, false, (d) => d === b.p);
      if (!between) continue;
      const steps = a.steps + between.length;
      if (!best || steps < best.steps)
        best = { from: a.p, to: b.p, pair: [first, second], steps };
    }
  return best;
}
export function schedule(w: World, from: number, to: number, theme: Theme) {
  const err = planError(w, from, to);
  if (err) return err;
  if (!themes.includes(theme)) return "請選擇課程";
  const s = w.institute!,
    old = s.course;
  if (old?.active) return "請先停課";
  s.course = {
    from,
    to,
    theme,
    active: true,
    started: w.time,
    roster: [],
    printed: old?.printed ?? 0,
    available: old?.available ?? 0,
    completed: old?.completed ?? 0,
    missed: old?.missed ?? 0,
    ...(old?.lastMiss ? { lastMiss: old.lastMiss } : {}),
    ...(old?.last ? { last: old.last } : {}),
  };
  return "";
}
export function printBooks(w: World) {
  const c = w.institute?.course;
  if (!c) return "請先排定課程";
  if (!supplied(w, gate)) return "研究站斷電";
  if (c.available > 16) return "上限 24 本，餘量不足以加印一批";
  if (w.cash < 40) return "資金不足";
  w.cash -= 40;
  w.spent += 40;
  allocate(w, "research", 40);
  c.printed += 8;
  c.available += 8;
  return "";
}
export function pauseCourse(w: World) {
  const c = w.institute?.course;
  if (!c) return;
  c.active = false;
  delete c.hold;
  if (c.roster.length) c.lastMiss = "closed";
  c.missed += c.roster.length;
  c.roster = [];
}
// An invitation affects the route score only. No seats are skipped or reserved.
export function courseBonus(
  c: Course,
  d: number,
  first?: number,
  seen?: Species,
  visible: Species[] = [],
) {
  if (first === undefined) return d === c.from ? 140 : 0;
  return first === c.from &&
    d === c.to &&
    seen &&
    visible.some((n) => contrast(c.theme, seen, n))
    ? 240
    : 0;
}
export function enroll(w: World, g: Guest) {
  const c = w.institute?.course;
  if (
    c?.active &&
    !c.hold &&
    c.available &&
    g.phase === 0 &&
    g.visit?.views === 1 &&
    g.seen &&
    g.firstDeck === c.from &&
    g.goal === c.to &&
    g.visit.entered >= c.started &&
    !c.roster.includes(g.id) &&
    !w.watch?.incident &&
    supplied(w, gate)
  ) {
    c.available--;
    c.roster.push(g.id);
  }
}
export function graduate(w: World, g: Guest, n: Species) {
  const c = w.institute?.course;
  if (
    !c?.active ||
    g.p !== c.to ||
    !g.seen ||
    !g.visit ||
    g.visit.views !== 2 ||
    !c.roster.includes(g.id) ||
    !contrast(c.theme, g.seen, n) ||
    !supplied(w, gate) ||
    w.watch?.incident
  )
    return;
  c.roster.splice(c.roster.indexOf(g.id), 1);
  c.last = [g.seen, n];
  g.visit.learned = true;
  g.visit.fieldCourse = true;
  if (++c.completed % 4 === 0) w.institute!.points++;
}
export function reconcile(w: World) {
  const c = w.institute?.course;
  if (!c?.roster.length) return;
  const guests = new Map(w.guests.map((g) => [g.id, g]));
  const kept = c.roster.filter((id) => {
    const g = guests.get(id);
    if (g?.phase === 0 && g.goal === c.to) return true;
    c.lastMiss =
      g?.visit?.evacuated || w.watch?.incident
        ? "evacuation"
        : g?.p !== c.to
          ? "diverted"
          : g.visit?.views !== 2
            ? "empty"
            : !supplied(w, gate)
              ? "power"
              : "mismatch";
    return false;
  });
  c.missed += c.roster.length - kept.length;
  c.roster = kept;
}
export function validCourse(w: World) {
  const c = w.institute?.course;
  if (c === undefined) return true;
  if (
    !c ||
    typeof c.active !== "boolean" ||
    (c.hold !== undefined && (typeof c.hold !== "boolean" || !c.active)) ||
    (c.lastMiss !== undefined &&
      (!c.missed ||
        typeof c.lastMiss !== "string" ||
        !Object.hasOwn(courseMiss, c.lastMiss))) ||
    !themes.includes(c.theme) ||
    c.from === c.to ||
    ![
      c.printed,
      c.available,
      c.completed,
      c.missed,
      c.started,
      c.from,
      c.to,
    ].every((n) => Number.isSafeInteger(n) && n >= 0) ||
    !w.land[c.from] ||
    !w.land[c.to] ||
    c.started > w.time ||
    c.available > 24 ||
    c.printed % 8 ||
    !Array.isArray(c.roster) ||
    (!c.active && c.roster.length) ||
    new Set(c.roster).size !== c.roster.length ||
    c.printed !== c.available + c.roster.length + c.completed + c.missed ||
    c.printed * 5 > w.spent ||
    c.completed * 2 + c.missed + c.roster.length > w.views
  )
    return false;
  if (
    c.completed === 0
      ? c.last !== undefined
      : !Array.isArray(c.last) ||
        c.last.length !== 2 ||
        c.last[0] === c.last[1] ||
        !c.last.every((n) => Object.hasOwn(catalog, n))
  )
    return false;
  return c.roster.every((id) =>
    w.guests.some(
      (g) =>
        g.id === id &&
        g.firstDeck === c.from &&
        g.seen &&
        g.visit?.views === 1 &&
        g.visit.entered >= c.started &&
        g.goal === c.to &&
        g.phase === 0,
    ),
  );
}
