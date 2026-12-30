import {recipe} from "./trayMenu.ts";
import { isAirBreather } from "./ichthyosaurs.ts";
import { milestone, seniorAt } from "./growth.ts";
import { N, x, z, catalog, type World } from "./world.ts";

type Animal = World["animals"][number];
export const limit = 12;
const measures = { 進食: "飢餓", 飲水: "口渴", 休息: "體力", 治療: "健康" };
export type EventEntry = {
  at: number;
  kind:
    | keyof typeof measures
    | "跨架抵達"
    | "登上樹架"
    | "探索富化"
    | "浮升換氣"
    | "林緣避雨"
    | "雨中潛伏"
    | "施工警戒"
    | "哺乳給"
    | "接受哺乳"
    | "分食給"
    | "取用留食"
    | "互動"
    | "成年"
    | "亞成年"
    | "食臺加強餐"
    | "倉儲加強餐"
    | "加強餐"
    | "加強餐缺款"
    | "高齡加餐"
    | "安寧訪視"
    | "高齡照護"
    | "老年";
  value: number;
};

export function logEvent(
  a: Animal,
  at: number,
  kind: EventEntry["kind"],
  value = 0,
) {
  const list = (a.journal ??= []);
  list.push({ at, kind, value });
  if (list.length > limit) list.shift();
}

export function validJournal(a: Pick<Animal,"id"|"species"|"journal"|"rearedSince"|"adultSince">, now: number, aquatic: boolean,tileCount=2025) {
  if (a.journal === undefined) return true;
  let prev = a.rearedSince ?? 0;
  return (
    Array.isArray(a.journal) &&
    a.journal.length <= limit &&
    a.journal.every((e) => {
      if (
        !e ||
        !Number.isSafeInteger(e.at) ||
        e.at < prev ||
        e.at > now ||
        typeof e.kind !== "string"
      )
        return false;
      prev = e.at;
      if(e.kind==="食臺加強餐")return Number.isInteger(e.value)&&e.value>=0&&e.value<tileCount;
      if(e.kind==="倉儲加強餐")return e.value===1;
      if(e.kind==="加強餐缺款")return e.value===0;
      if(e.kind==="加強餐")return e.value===recipe(a).price;
      if(e.kind==="高齡加餐")return e.value===20 && e.at>=seniorAt(a);
      if(e.kind==="安寧訪視")return e.at>=seniorAt(a) && Number.isFinite(e.value) && e.value>=0 && e.value<=100;
      if(e.kind==="高齡照護")return e.value===0 && e.at>=seniorAt(a);
      if (e.kind === "浮升換氣")
        return isAirBreather(a.species) && e.value === 0;
      if (e.kind === "雨中潛伏" || e.kind === "林緣避雨")
        return (
          !aquatic &&
          (e.kind === "雨中潛伏") === (catalog[a.species].domain === "兩棲") &&
          Number.isInteger(e.value) &&
          e.value >= 0 &&
          e.value < tileCount
        );
      if (e.kind === "跨架抵達" || e.kind === "登上樹架" || e.kind === "施工警戒" || e.kind === "探索富化")
        return Number.isInteger(e.value) && e.value >= 0 && e.value < tileCount;
      if (e.kind === "哺乳給" || e.kind === "接受哺乳" || e.kind === "互動" || e.kind === "分食給" || e.kind === "取用留食")
        return Number.isSafeInteger(e.value) && e.value > 0 && e.value !== a.id;
      if (e.kind === "成年" || e.kind === "亞成年" || e.kind === "老年")
        return e.value === 0 && e.kind === milestone(a, e.at);
      return (
        Object.hasOwn(measures, e.kind) &&
        !(aquatic && e.kind === "飲水") &&
        Number.isFinite(e.value) &&
        e.value >= 0 &&
        e.value <= 100
      );
    })
  );
}

export function healthText(h: number) {
  // Do not offer a paid treatment alongside a rounded '100'.
  return h < 100 && h >= 99.5
    ? h > 99.9
      ? "<100"
      : h.toFixed(1)
    : String(Math.round(h));
}

export function describe(e: EventEntry) {
  if(e.kind==="食臺加強餐")return "食臺加強餐 · "+(x(e.value)+1)+","+(z(e.value)+1);
  if(e.kind==="倉儲加強餐")return "加強餐 · 使用庫存一份";
  if(e.kind==="加強餐缺款")return "經費不足，改吃普通餐，未加扣款";
  if(e.kind==="加強餐")return "加強餐 · 照護費 $"+e.value;
  if(e.kind==="高齡加餐")return "高齡加餐 · 體力 +20";
  if(e.kind==="安寧訪視")return "獸醫完成安寧訪視 · 體力 " + Math.round(e.value);
  if(e.kind==="高齡照護")return "獸醫完成高齡照護";
  if(e.kind==="跨架抵達")return "跨架抵達 · ("+(x(e.value)+1)+", "+(z(e.value)+1)+")";
  if (e.kind === "登上樹架") return "登上樹架 · (" + (x(e.value)+1) + ", " + (z(e.value)+1) + ")";
  if (e.kind === "探索富化")
    return "探索富化 · (" + (x(e.value) + 1) + ", " + (z(e.value) + 1) + ")";
  if (e.kind === "浮升換氣") return "浮至水面，以肺換氣";
  if (e.kind === "雨中潛伏" || e.kind === "林緣避雨")
    return e.kind + " · (" + (x(e.value) + 1) + ", " + (z(e.value) + 1) + ")";
  if (e.kind === "施工警戒")
    return (
      "施工警戒 · 聲源 (" + (x(e.value) + 1) + ", " + (z(e.value) + 1) + ")"
    );
  if (e.kind === "哺乳給") return "哺乳給幼體 " + e.value;
  if (e.kind === "接受哺乳") return "接受母獸 " + e.value + " 哺乳";
  if (e.kind === "分食給") return "分食給幼鳥 " + e.value;
  if (e.kind === "取用留食") return "取用親鳥 " + e.value + " 的留食";
  if (e.kind === "互動") return "與同伴 " + e.value + " 互動";
  if (e.kind === "成年" || e.kind === "亞成年" || e.kind === "老年")
    return "進入" + e.kind + "期";
  return (
    e.kind +
    " · " +
    measures[e.kind] +
    " " +
    (e.kind === "治療" ? healthText(e.value) : Math.round(e.value)) +
    " → " +
    (e.kind === "休息" || e.kind === "治療" ? 100 : 0)
  );
}

// Deduplicate adjacent edits during a single construction burst.
// Never suspend feeding, social contact, rest or an airborne passage.
export function alertable(a: Animal) {
  return (
    a.health === 100 &&
    !a.contact &&
    !a.passage &&
    !["進食", "飲水", "休息", "浮升換氣"].includes(a.action) &&
    !(catalog[a.species].domain === "飛行" && a.path.length)
  );
}
export function disturbance(a: Animal, now: number, window = 30) {
  const events = a.journal;
  if (!events) return;
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i];
    if (now - e.at >= window || e.kind === "治療") return;
    if (e.kind === "施工警戒" && now >= e.at) return e;
  }
}
export function construction(w: World, p: number) {
  for (const a of w.animals) {
    if (
      !alertable(a) ||
      disturbance(a, w.time, 80) ||
      a.journal?.some((e) => e.kind === "治療" && w.time - e.at < 30)
    )
      continue;
    const to = a.path[0] ?? a.p;
    const dx = x(a.p) + (x(to) - x(a.p)) * a.t - x(p);
    const dz = z(a.p) + (z(to) - z(a.p)) * a.t - z(p);
    if (dx * dx + dz * dz <= 6.25) logEvent(a, w.time, "施工警戒", p);
  }
}
