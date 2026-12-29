import { milestone } from "./growth.ts";
import type { World } from "./world.ts";

type Animal = World["animals"][number];
export const limit = 12;
const measures = { 進食: "飢餓", 飲水: "口渴", 休息: "體力", 治療: "健康" };
export type EventEntry = {
  at: number;
  kind:
    keyof typeof measures | "分食給" | "取用留食" | "互動" | "成年" | "亞成年";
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

export function validJournal(a: Animal, now: number, aquatic: boolean) {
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
      if (e.kind === "互動" || e.kind === "分食給" || e.kind === "取用留食")
        return Number.isSafeInteger(e.value) && e.value > 0 && e.value !== a.id;
      if (e.kind === "成年" || e.kind === "亞成年")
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
  if (e.kind === "分食給") return "分食給幼鳥 " + e.value;
  if (e.kind === "取用留食") return "取用親鳥 " + e.value + " 的留食";
  if (e.kind === "互動") return "與同伴 " + e.value + " 互動";
  if (e.kind === "成年" || e.kind === "亞成年") return "進入" + e.kind + "期";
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
