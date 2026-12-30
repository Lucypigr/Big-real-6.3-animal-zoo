import type { World } from "./world.ts";
import { extinct } from "./institute.ts";

export const metrics = {
  完成觀賞: 500,
  茶屋營收: 5000,
  不同物種: 12,
  最低健康: 100,
  現場解說: 100,
  園內出生的子代: 20,
  史前物種: 10,
  維護員完修: 50,
} as const;
export type Metric = keyof typeof metrics;
export type Challenge = { seconds: number; goals: [Metric, number][] };
export function validateChallenge(c: Challenge) {
  if (
    !c ||
    typeof c !== "object" ||
    Object.keys(c).length !== 2 ||
    !Number.isInteger(c.seconds) ||
    c.seconds < 30 ||
    c.seconds > 1250
  )
    throw Error("限時請填 30 至 1250 秒的整數");
  if (!Array.isArray(c.goals) || !c.goals.length || c.goals.length > 3)
    throw Error("請選一至三個目標");
  const seen = new Set<string>();
  for (const item of c.goals) {
    if (
      !Array.isArray(item) ||
      item.length !== 2 ||
      typeof item[0] !== "string" ||
      !Object.hasOwn(metrics, item[0])
    )
      throw Error("目標類型不符");
    const [name, n] = item;
    if (seen.has(name)) throw Error("目標不可重複");
    if (!Number.isInteger(n) || n < 1 || n > metrics[name])
      throw Error(name + " 請填 1 至 " + metrics[name] + " 的整數");
    seen.add(name);
  }
}
function measure(w: World, name: Metric): number {
  switch (name) {
    case "完成觀賞":
      return w.views;
    case "茶屋營收":
      return w.sales;
    case "不同物種":
      return new Set(w.animals.map((a) => a.species)).size;
    case "最低健康":
      return w.animals.length
        ? Math.floor(Math.min(...w.animals.map((a) => a.health)))
        : 0;
    case "現場解說":
      return (w.institute?.cases ?? []).reduce((s, c) => s + c.lessons, 0);
    case "園內出生的子代":
      return w.animals.filter((a) => a.parents).length;
    case "史前物種":
      return new Set(w.animals.map((a) => a.species).filter(extinct)).size;
    case "維護員完修":
      return (w.personnel?.repairs ?? 0) + (w.personnel?.partner?.repairs ?? 0);
  }
}
export function objectives(w: World, c: Challenge): [string, number, number][] {
  return c.goals.map(([key, n]) => [key, measure(w, key), n]);
}
