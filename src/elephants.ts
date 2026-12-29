import data from "./elephants.json" with { type: "json" };
import type { Care } from "./equids.ts";
export const elephantModels = data.species;
export type Elephant = keyof typeof elephantModels;
export const elephants = Object.keys(elephantModels) as Elephant[];
export const isElephant = (s: unknown): s is Elephant =>
  typeof s === "string" && Object.hasOwn(elephantModels, s);
export function elephantMap<T>(fn: (s: Elephant) => T) {
  return Object.fromEntries(elephants.map((s) => [s, fn(s)])) as Record<
    Elephant,
    T
  >;
}
export const pachyderms: Record<Elephant, Care> = {
  非洲草原象: {
    grass: [155, 156, 89, 0.192, 0.38],
    bank: ["#8d8742", "#936b43", 0.72, 0.8],
    soil: ["183,142,103", "189,153,105"],
    coats: ["土灰", "赭灰", "淺灰"],
    care: [
      "草食 · 草葉、樹皮與嫩枝",
      "象群需要開闊草地及多處植食臺。留出低平水岸供長鼻汲水。",
    ],
    area: 12,
    extraTray: true,
    gestation: 128,
    minutes: 32,
    size: 0.395,
    head: 0.122,
    tail: -0.238,
  },
  亞洲象: {
    grass: [112, 147, 71, 0.279, 0.46],
    bank: ["#637744", "#845731", 0.65, 0.91],
    soil: ["153,128,86", "161,135,104"],
    coats: ["灰褐粉斑", "煙褐粉斑", "深灰粉斑"],
    care: [
      "草食 · 竹葉、草本與果實",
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
  長毛象: {
    grass: [152, 148, 98, 0.144, 0.28],
    bank: ["#918861", "#977f62", 0.56, 0.72],
    soil: ["171,153,124", "188,168,138"],
    coats: ["深栗長毛", "棕褐長毛", "煙棕長毛"],
    care: [
      "草食 · 草原禾草與莎草",
      "史前推測重建。保留象群轉向淨空，讓幼獸可從多個方向抵達水岸與食臺。",
    ],
    area: 11,
    extraTray: true,
    gestation: 124,
    minutes: 31,
    size: 0.411,
    head: 0.13,
    tail: -0.245,
  },
};
