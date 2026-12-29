import data from "./sauropods.json" with { type: "json" };
import type { Care } from "./equids.ts";
export const sauropodModels = data.species;
export type Sauropod = keyof typeof sauropodModels;
export const sauropods = Object.keys(sauropodModels) as Sauropod[];
export const isSauropod = (s: unknown): s is Sauropod =>
  typeof s === "string" && Object.hasOwn(sauropodModels, s);
export function sauropodMap<T>(fn: (s: Sauropod) => T) {
  return Object.fromEntries(sauropods.map((s) => [s, fn(s)])) as Record<
    Sauropod,
    T
  >;
}
export const longNecks: Record<Sauropod, Care> = {
  歐羅巴龍: {
    grass: [155, 156, 89, 0.192, 0.38],
    bank: ["#8d8742", "#936b43", 0.72, 0.8],
    soil: ["183,142,103", "189,153,105"],
    coats: ["赭黃", "土棕", "茶褐"],
    care: [
      "草食 · 草葉、樹皮與嫩枝",
      "群居大型植食動物需要開闊草地及多處植食臺。留出低平水岸供長頸俯身。",
    ],
    area: 11,
    extraTray: true,
    gestation: 128,
    minutes: 32,
    size: 0.395,
    head: 0.122,
    tail: -0.238,
  },
  馬扎爾龍: {
    grass: [112, 147, 71, 0.279, 0.46],
    bank: ["#637744", "#845731", 0.65, 0.91],
    soil: ["153,128,86", "161,135,104"],
    coats: ["青綠斑", "灰綠斑", "墨綠斑"],
    care: [
      "草食 · 蕨葉、嫩枝與種子",
      "在林緣配置多個食臺，避免家族成員擠在狹窄池岸。",
    ],
    area: 10,
    extraTray: true,
    gestation: 121,
    minutes: 29,
    size: 0.419,
    head: 0.141,
    tail: -0.214,
  },
  阿馬加龍: {
    grass: [152, 148, 98, 0.144, 0.28],
    bank: ["#918861", "#977f62", 0.56, 0.72],
    soil: ["171,153,124", "188,168,138"],
    coats: ["栗紅", "紅褐", "赭紅"],
    care: [
      "草食 · 蘇鐵、蕨類與嫩葉",
      "史前推測重建。保留長尾轉向淨空，讓幼獸可從多個方向抵達水岸與食臺。",
    ],
    area: 12,
    extraTray: true,
    gestation: 124,
    minutes: 31,
    size: 0.411,
    head: 0.13,
    tail: -0.245,
  },
};
