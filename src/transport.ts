import { width as sideOf, shiftTile as moveBy, tileAt } from "./board.ts";
import {
  beatsWalk,
  boardingDirection,
  journey,
  maxCells,
  onPlatform,
  planLine,
  stopFee,
  stopsOf,
  validRoute,
} from "./multistop.ts";
import { prices } from "./gift.ts";
import {
  authorized,
  demand,
  travelStep,
  travelTime,
  validDriver,
  type Driver,
} from "./drive.ts";
import { cableBooked } from "./cable.ts";
import { weatherHold } from "./hazards.ts";
import { slowTransit } from "./climate.ts";
import { allocate } from "./finance.ts";
import { evacuating } from "./safety.ts";
import { naturalTree } from "./woodland.ts";
import { breaksIsolation, edit, invalidate, near, gate, guestSpeed, N, route, x, z, type World } from "./world.ts";

type Guest = World["guests"][number];
type Rider = { id: number; since: number };
export const capacity = 4,
  waitingLimit = 4,
  travelTicks = 6,
  serviceLimit = 24,
  serviceFee = 38,
  dispatchFee = 2;
export const ridePrices = [4, 8, 12],
  headways = [6, 12, 24];
export type RideLine = {
  driver?: Driver;
  track: number[];
  // One unit per tick, exactly travelTicks units per cell. No accumulated float drift.
  at: number;
  direction: 1 | -1;
  mode: "行駛" | "停靠" | "停駛" | "待修" | "欠費";
  fare: number;
  dwell: number;
  wait: number;
  wear: number;
  stops?: number[];
  queue: Rider[][];
  onboard: number[];
};
export type Transport = {
  version: 1;
  income: number;
  costs: number;
  completed: number;
  boarded: number;
  released: number;
  departures: number;
  services: number;
  line?: RideLine;
};
export const trackCost = (cells: number) => 180 + 22 * cells;
const end = (l: RideLine) => (l.track.length - 1) * travelTicks;
const terminal = (l: RideLine) =>
  l.stops ? onPlatform(l) >= 0 : l.at === 0 || l.at === end(l);
export function corridor(w: World, a: number, b: number) {
  if (![a, b].every((i) => Number.isInteger(i) && w.land[i]?.type === "步道"))
    return { error: "兩站都要設在步道上" } as const;
  if (x(a) !== x(b) && z(a) !== z(b))
    return { error: "請選一直線上的兩站" } as const;
  const step = x(a) === x(b) ? N : 1;
  const length = Math.abs(x(a)-x(b))+Math.abs(z(a)-z(b)) + 1;
  if (length < 4) return { error: "接駁車需至少四格連續步道" } as const;
  const track = Array.from({ length }, (_, i) => tileAt(Math.min(x(a),x(b))+(step===1?i:0),Math.min(z(a),z(b))+(step===N?i:0)));
  if(track.some(p=>w.shelters?.sites[p]))return {error:"接駁車道須避開避難處"} as const;
  if (
    track.some((p) => w.land[p].type !== "步道" || w.land[p].h !== w.land[a].h)
  )
    return { error: "請先連接同高步道，中間不可穿過展臺或茶屋" } as const;
  if (!route(w, gate, false, (p) => p === a))
    return { error: "請先把步道連回入口" } as const;
  return { track, cost: trackCost(length) } as const;
}
export function longest(w: World) {
  let best: number[] = [];
  for (const [i, c] of w.land.entries()) {
    if (c.type !== "步道"||w.shelters?.sites[i]) continue;
    for (const step of [1, N]) {
      const cells = [i];
      for (
        let p = moveBy(i,+(step===1),+(step===N));
        p>=0 && p < w.land.length &&
        (step === N || z(p) === z(i)) &&
        !w.shelters?.sites[p] &&
        w.land[p].type === "步道" &&
        w.land[p].h === c.h;
        p=moveBy(p,+(step===1),+(step===N))
      )
        cells.push(p);
      if (
        cells.length > best.length &&
        cells.length >= 4 &&
        route(w, gate, false, (p) => p === i)
      )
        best = cells;
    }
  }
  return best;
}
function pay(w: World, cost: number) {
  w.spent += cost;
  w.cash -= cost;
  w.transport!.costs += cost;
  allocate(w, "transport", cost);
}
export function layLine(w: World, a: number, b: number) {
  if (evacuating(w)) return "撤離期間暫停施工";
  if (w.transport?.line) return "已有接駁線，改線前請先停駛並拆線";
  const result = corridor(w, a, b);
  if (!result.track) return result.error;
  return install(w, result);
}
export function layStops(w: World, stops: number[]) {
  if (evacuating(w)) return "撤離期間暫停施工";
  if (w.transport?.line) return "請先停駛並拆線";
  if (stops.length < 3) return "至少需要三站";
  const r = planLine(w, stops);
  if (!r.track) return r.error;
  return install(w, r, stops);
}
function install(
  w: World,
  result: { cost: number; track: number[] },
  stops?: number[],
) {
  if (w.cash < result.cost) return "施工尚缺 $" + (result.cost - w.cash);
  w.transport ??= {
    version: 1,
    income: 0,
    costs: 0,
    completed: 0,
    boarded: 0,
    released: 0,
    departures: 0,
    services: 0,
  };
  w.transport.line = {
    track: result.track,
    at: 0,
    direction: 1,
    mode: "停駛",
    fare: 4,
    dwell: 12,
    wait: 0,
    wear: 0,
    ...(stops ? { stops: stops.slice() } : {}),
    queue: stops?.map(() => []) ?? [[], []],
    onboard: [],
  };
  pay(w, result.cost);
  return "";
}
// The road remains the boarding node. Its optional adjoining lot only holds the queue.
export function bayError(w:World,p:number,q:number){
  const l=w.transport?.line;
  if(!l || running(l) || evacuating(w))return "請先停駛並解除警報";
  if(!stopsOf(l).includes(p))return "請選接駁站";
  if(w.land[p].rear!==undefined)return "本站已有候車亭";
  const c=w.land[q];
  if(!near(p,w).includes(q)||c?.type!=="草地"||c.h!==w.land[p].h||
    c.wingOf!==undefined||c.bush||c.surface||w.enrichment?.[q])return "請選站旁一格同高空地";
  if(naturalTree(w,q))return "請保留樹木或先確認砍伐";
  if(w.cash<stopFee)return "候車亭施工資金不足";
  const probe=structuredClone(w);
  probe.cash+=10000;
  return edit(probe,q,"圍欄")||"";
}
export function addBay(w:World,p:number,q:number){
  const error=bayError(w,p,q);
  if(error)return error;
  w.land[p].rear=q;
  w.land[q].wingOf=p;
  invalidate(w,q);
  pay(w,stopFee);
  return "";
}
export function removeBay(w:World,p:number){
  const l=w.transport?.line;
  if(!l||running(l)||evacuating(w))return "請先停駛並解除警報";
  if(!stopsOf(l).includes(p)||w.land[p].rear===undefined)return "本站沒有候車亭";
  if(!safeRelease(w,[p]))return "請先用圍欄隔開不同物種";
  releaseBay(w,p);
  return "";
}
function safeRelease(w:World,stops:number[]){
  if(!stops.some(p=>w.land[p].rear!==undefined))return true;
  const probe=structuredClone(w);
  for(const p of stops)releaseBay(probe,p);
  return !breaksIsolation(probe);
}
function releaseBay(w:World,p:number){
  const q=w.land[p].rear;
  if(q===undefined)return;
  delete w.land[q].wingOf;
  delete w.land[p].rear;
  invalidate(w,q);
}
export function adjustStop(w: World, p: number) {
  const l = w.transport?.line;
  if (!l || running(l) || evacuating(w)) return "請先停駛並解除警報";
  const i = l.track.indexOf(p);
  if (i <= 0 || i >= l.track.length - 1) return "請選線內中途站";
  const s = stopsOf(l);
  const removing = s.includes(p);
  const next = removing
    ? s.filter((n) => n !== p)
    : l.track.filter((n) => n === p || s.includes(n));
  if(removing && !safeRelease(w,[p]))return "請先用圍欄隔開不同物種";
  if (removing && i * travelTicks === l.at && l.mode !== "停駛")
    return "請先恢復營運或保養";
  if (next.length === 2) {
    const base = corridor(w, next[0], next[1]).track;
    if (
      !base ||
      base.length !== l.track.length ||
      base.some((n, j) => l.track[j] !== n)
    )
      return "自訂彎道需保留至少一個中途站";
    delete l.stops;
  } else {
    if (!validRoute(w, { ...l, stops: next }))
      return "上限六站，兩站間至少留一格步道";
    if (!removing) {
      if (w.cash < stopFee) return "站臺施工資金不足";
      pay(w, stopFee);
    }
    l.stops = next;
  }
  if(removing)releaseBay(w,p);
  l.queue = next.map(() => []);
  return "";
}
export function running(l: RideLine) {
  return l.mode === "行駛" || l.mode === "停靠";
}
function unload(w:World,t: Transport) {
  for(const [i,p] of stopsOf(t.line!).entries()){
    if(w.land[p].rear===undefined)continue;
    for(const r of t.line!.queue[i]){
      const g=w.guests.find(g=>g.id===r.id);
      if(g)delete g.walk;
    }
  }
  const l = t.line!;
  delete l.driver;
  t.released += l.onboard.length + l.queue.reduce((n, q) => n + q.length, 0);
  l.queue = l.queue.map(() => []);
  l.onboard = [];
  l.wait = 0;
}
// Passenger positions and remaining paths are authoritative on every tick,
// even halfway across a segment. Interrupted trips are never charged.
export function evacuateRide(w: World) {
  const l = w.transport?.line;
  if (!l || !running(l)) return;
  unload(w,w.transport!);
  l.mode = "停駛";
}
export function operate(w: World) {
  const l = w.transport?.line;
  if (!l) return "請先建線";
  if (running(l)) {
    evacuateRide(w);
    return "";
  }
  if (evacuating(w)) return "撤離期間不可發車";
  if (weatherHold(w)) return "強風停駛，風暴結束後可恢復";
  if (l.wear >= serviceLimit) return "車輛待修，請先保養";
  if (w.cash < dispatchFee) return "資金不足，請先準備發車費";
  l.mode = terminal(l) ? "停靠" : "行駛";
  l.wait = l.dwell;
  if (l.mode === "行駛") l.wait = 0;
  return "";
}
export function maintain(w: World) {
  const l = w.transport?.line;
  if (!l || running(l)) return "保養前請停駛";
  if (!l.wear) return "車輛無需保養";
  if (w.cash < serviceFee) return "保養資金不足";
  pay(w, serviceFee);
  w.transport!.services++;
  l.wear = 0;
  l.mode = "停駛";
  return "";
}
export function removeLine(w: World) {
  if (!w.transport?.line) return "尚未建線";
  if (running(w.transport.line)) return "拆線前請先停駛";
  if(!safeRelease(w,stopsOf(w.transport.line)))return "請先用圍欄隔開不同物種";
  for(const p of stopsOf(w.transport.line))releaseBay(w,p);
  delete w.transport.line;
  return "";
}
export function setTerms(w: World, fare: number, dwell: number) {
  const l = w.transport?.line;
  if (!l || running(l)) return "請先停駛再調整";
  if (!ridePrices.includes(fare) || !headways.includes(dwell))
    return "無此票價或候車時間";
  l.fare = fare;
  l.dwell = dwell;
  return "";
}
function stop(l: RideLine, g: Guest): number | undefined {
  if (l.stops) {
    if (g.t || g.wait || !g.path.length) return;
    const i = l.stops.indexOf(g.p);
    return i < 0 ? undefined : i;
  }
  if (g.t || g.wait || g.path.length < l.track.length - 1) return;
  if (g.p === l.track[0]) return 0;
  if (g.p === l.track.at(-1)) return 1;
}
function along(l: RideLine, g: Guest, i: number) {
  if (l.stops) return !!journey(l, g);
  const start = i ? l.track.length - 1 : 0;
  for (let k = 1; k < l.track.length; k++)
    if (g.path[k - 1] !== l.track[start + (i ? -k : k)]) return false;
  return true;
}
function wants(w: World, l: RideLine, g: Guest, i: number) {
  // Compare departure time and fare against walking the same path. Tea money
  // is reserved when the next stop is a shop.
  if (
    g.outing?.detour ||
    l.queue[i].length >= waitingLimit ||
    g.budget <
      l.fare + (g.outing?.room?.rate ?? 0) +
        (g.phase === 1
          ? w.land[g.goal]?.gift
            ? prices[w.land[g.goal].gift!.product]
            : 12
          : 0) ||
    !along(l, g, i)
  )
    return false;
  if (l.stops) return beatsWalk(l, g);
  const duration = travelTime(l, end(l)),
    dist = travelTime(l, i ? end(l) - l.at : l.at);
  const toward = (l.direction > 0 ? 1 : 0) === i;
  const eta =
    l.mode === "停靠"
      ? dist === 0
        ? l.wait || l.dwell
        : duration + l.wait + l.dwell
      : toward
        ? dist + l.dwell
        : 2 * duration - dist + 2 * l.dwell;
  const walk = (l.track.length - 1) / guestSpeed;
  const valueOfTime = 1.5 + (g.id % 4);
  return eta + duration + l.fare * valueOfTime < walk;
}
function depart(
  w: World,
  l: RideLine,
  t: Transport,
  guests: Map<number, Guest>,
) {
  const i = onPlatform(l);
  if (!demand(l)) return;
  if (w.cash < dispatchFee) {
    unload(w,t);
    l.mode = "欠費";
    return;
  }
  pay(w, dispatchFee);
  t.departures++;
  l.wear++;
  l.direction = l.stops ? boardingDirection(l, guests) : i === 0 ? 1 : -1;
  l.queue[i] = l.queue[i].filter(({ id }) => {
    if (
      l.onboard.length >= capacity ||
      (l.stops && journey(l, guests.get(id)!)?.d !== l.direction)
    )
      return true;
    l.onboard.push(id);
    t.boarded++;
    return false;
  });
  l.mode = "行駛";
}
export function shuttleTick(w: World) {
  const t = w.transport!,
    l = t.line!;
  if (!running(l)) return;
  if (evacuating(w) || weatherHold(w)) {
    evacuateRide(w);
    return;
  }
  const held = new Set<number>();
  const released = new Set<number>();
  const guests = new Map(w.guests.map((g) => [g.id, g]));
  for (const id of l.onboard) held.add(id);
  if (l.mode === "行駛") {
    const delayed = slowTransit(w) || !travelStep(l);
    if (!delayed) l.at += l.direction;
    for (const id of l.onboard) {
      const g = guests.get(id)!;
      held.add(id);
      if (delayed) continue;
      if (l.at % travelTicks === 0) {
        g.p = g.path.shift()!;
        g.t = 0;
      } else
        g.t =
          (l.direction > 0
            ? l.at % travelTicks
            : travelTicks - (l.at % travelTicks)) / travelTicks;
    }
    if (!delayed && terminal(l)) {
      l.onboard = l.onboard.filter((id) => {
        const g = guests.get(id)!;
        if (l.stops && journey(l, g)?.d === l.direction) return true;
        g.budget -= l.fare;
        t.completed++;
        w.cash += l.fare;
        t.income += l.fare;
        return false;
      });
      if (l.wear >= serviceLimit) {
        unload(w,t);
        l.mode = "待修";
        return held;
      }
      l.mode = "停靠";
      l.wait = l.dwell;
    }
  }
  for (const i of l.queue.keys()) {
    l.queue[i] = l.queue[i].filter((q) => {
      const g = guests.get(q.id);
      if (!g || w.time - q.since >= 90 || stop(l, g) !== i || !along(l, g, i)) {
        t.released++;
        if (g) released.add(g.id);
        return false;
      }
      held.add(q.id);
      return true;
    });
  }
  if (l.driver && !demand(l)) delete l.driver.permit;
  for (const g of w.guests) {
    if (held.has(g.id) || released.has(g.id) || g.outing?.regroup) continue;
    if(g.boatPass&&(w.boat?.line?.riders.includes(g.id)||w.boat?.line?.queue.some(q=>q.id===g.id)))continue;
    if(g.skyPass&&(w.balloon?.line?.riders.includes(g.id)||w.balloon?.line?.queue.some(q=>q.id===g.id)))continue;
    if (w.cable?.line && cableBooked(w.cable.line, g.id)) continue;
    const i = stop(l, g);
    if (i === undefined || !wants(w, l, g, i)) continue;
    if (
      !l.queue[i].length &&
      onPlatform(l) === i &&
      l.mode === "停靠" &&
      l.wait === 0
    )
      l.wait = l.dwell;
    l.queue[i].push({ id: g.id, since: w.time });
    held.add(g.id);
  }
  if (l.mode === "停靠") {
    if (l.wait > 0) l.wait--;
    if (l.wait === 0 && demand(l) && authorized(l)) depart(w, l, t, guests);
  }
  return held;
}

const whole = (n: number) => Number.isSafeInteger(n) && n >= 0;
export function validTransport(w: World) {
  const t = w.transport;
  if (t === undefined) return true;
  if (
    !t ||
    t.version !== 1 ||
    ![
      t.costs,
      t.income,
      t.completed,
      t.boarded,
      t.released,
      t.departures,
      t.services,
    ].every(whole) ||
    t.costs > w.spent ||
    t.boarded < t.completed ||
    t.boarded > capacity * t.departures ||
    t.services > t.departures ||
    t.income % 4 ||
    t.income < 4 * t.completed ||
    t.income > 12 * t.completed ||
    t.costs <
      trackCost(4) + dispatchFee * t.departures + serviceFee * t.services
  )
    return false;
  const l = t.line;
  if (l === undefined) return true;
  if (
    !l ||
    !Array.isArray(l.track) ||
    l.track.length < 4 ||
    l.track.length > (l.stops ? maxCells : sideOf(w)) ||
    !l.track.every((p) => whole(p) && p>=0 && p < w.land.length)
  )
    return false;
  if (l.stops !== undefined && (!Array.isArray(l.stops) || !validRoute(w, l)))
    return false;
  const expected = l.stops
    ? l.track
    : corridor(w, l.track[0], l.track.at(-1)!).track;
  if (
    !expected ||
    expected.length !== l.track.length ||
    expected.some((p, i) => p !== l.track[i])
  )
    return false;
  if (
    ![1, -1].includes(l.direction) ||
    !ridePrices.includes(l.fare) ||
    !headways.includes(l.dwell) ||
    !whole(l.at) ||
    l.at > end(l) ||
    !whole(l.wait) ||
    l.wait > l.dwell ||
    !whole(l.wear) ||
    l.wear > serviceLimit ||
    l.wear > t.departures ||
    t.costs <
      trackCost(l.track.length) +
        ((l.stops?.length ?? 2) - 2) * stopFee +
        dispatchFee * t.departures +
        serviceFee * t.services ||
    (l.mode === "停靠" && l.wear === serviceLimit) ||
    ((l.mode === "待修" || l.mode === "欠費") && !terminal(l)) ||
    !["停駛", "停靠", "行駛", "待修", "欠費"].includes(l.mode) ||
    (l.mode === "停靠" && !terminal(l)) ||
    (l.mode !== "停靠" && l.wait !== 0) ||
    (l.mode === "行駛" &&
      ((l.at === 0 && l.direction === -1) ||
        (l.at === end(l) && l.direction === 1))) ||
    (running(l) && evacuating(w)) ||
    (l.mode === "待修" && l.wear < serviceLimit)
  )
    return false;
  if (
    !Array.isArray(l.onboard) ||
    l.onboard.length > capacity ||
    (l.mode !== "行駛" &&
      !(l.stops && l.mode === "停靠") &&
      l.onboard.length) ||
    !Array.isArray(l.queue) ||
    l.queue.length !== (l.stops?.length ?? 2) ||
    t.completed + l.onboard.length > t.boarded
  )
    return false;
  const ids = new Set<number>();
  const claim = (id: number) => {
    if (ids.has(id) || !whole(id)) return;
    ids.add(id);
    const g = w.guests.find((g) => g.id === id);
    if (g && g.budget >= l.fare && !g.wait && g.path.at(-1) === g.goal)
      return g;
  };
  for (const i of l.queue.keys()) {
    const q = l.queue[i];
    if (
      !Array.isArray(q) ||
      q.length > waitingLimit ||
      (!running(l) && q.length)
    )
      return false;
    let last = -1;
    for (const rider of q) {
      if (
        !rider ||
        !whole(rider.since) ||
        rider.since > w.time ||
        w.time - rider.since >= 90 ||
        rider.since < last
      )
        return false;
      last = rider.since;
      const g = claim(rider.id);
      if (!g || stop(l, g) !== i || !along(l, g, i)) return false;
    }
  }
  const s = l.direction === 1 ? l.at : end(l) - l.at;
  for (const id of l.onboard) {
    const g = claim(id);
    if (!g || g.t !== (s % travelTicks) / travelTicks) return false;
    const index = Math.floor(s / travelTicks);
    if (l.stops) {
      if (
        g.p !==
          l.track[l.direction === 1 ? index : l.track.length - 1 - index] ||
        journey(l, g)?.d !== l.direction
      )
        return false;
      continue;
    }
    for (let j = index; j < l.track.length; j++) {
      const p = l.track[l.direction === 1 ? j : l.track.length - 1 - j];
      if ((j === index ? g.p : g.path[j - index - 1]) !== p) return false;
    }
  }
  return validDriver(l);
}
