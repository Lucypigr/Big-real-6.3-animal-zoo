import data from "./permian.json" with { type: "json" };
const entries = data.species;
export type Permian = keyof typeof entries;
export const fossilNames = Object.keys(entries) as Permian[];
export function isPermian(name: unknown): name is Permian {
  return typeof name === "string" && Object.hasOwn(entries, name);
}
export function synapsid(name: unknown) {
  return name === "異齒龍" || isPermian(name);
}
export function herbivore(name: unknown) {
  return isPermian(name) && entries[name].grazer;
}
export function fossils<T>(fn: (name: Permian) => T) {
  return Object.fromEntries(fossilNames.map((n) => [n, fn(n)])) as Record<
    Permian,
    T
  >;
}
export const reconstructions = fossils((name) => ({
  ...entries[name],
  domain: "陸地" as const,
  extinct: true,
}));
const assets = new Map(fossilNames.map((n) => [entries[n].asset, entries[n]]));
export function fossilAsset(key: string) {
  return assets.get(key);
}
export function fossilSize(name: unknown) {
  return isPermian(name) ? entries[name].length / 4 : 1;
}
export function cranial(
  name: Permian,
  x: number,
  y: number,
  z: number,
): [number, number, number] {
  const p = entries[name];
  return [1.64 - (1.64 - x) * p.jaw, 0.34 + (y - 0.34) * p.height, z * p.width];
}
type Life = {
  care: [string, string];
  grass: number[];
  bank: [string, string, number, number];
  soil: [string, string];
  coats: string[];
  minutes: number;
  size: number;
  head: number;
  tail: number;
  area: number;
  incubation: number;
  crest: number;
};
export const fern: Record<Permian, Life> = {
  楔齒龍: {
    care: ["肉食 · 推測以小型脊椎動物為食", "低矮背脊，沿池岸留平地連通食臺。"],
    grass: [163, 148, 87, 0.17, 0.44],
    bank: ["#89924b", "#a47344", 0.56, 0.81],
    soil: ["242,175,98", "203,144,78"],
    coats: ["栗褐", "赤銹", "灰栗"],
    minutes: 17,
    size: 0.51,
    head: 0.15,
    tail: -0.14,
    area: 5,
    incubation: 31,
    crest: 0.23,
  },
  切齒龍: {
    care: ["肉食 · 細長顎的食性仍待考證", "沿食臺到飲水岸留出可轉向的草地。"],
    grass: [143, 158, 84, 0.21, 0.38],
    bank: ["#709150", "#916951", 0.48, 0.83],
    soil: ["218,180,110", "196,132,75"],
    coats: ["苔綠", "黃綠", "藍灰"],
    minutes: 19,
    size: 0.48,
    head: 0.12,
    tail: -0.12,
    area: 6,
    incubation: 36,
    crest: 0.45,
  },
  櫛椎龍: {
    care: [
      "肉食 · 推測以脊椎動物為食",
      "保持食臺和水岸之間暢通，方便長尾轉身。",
    ],
    grass: [154, 137, 64, 0.19, 0.47],
    bank: ["#918b41", "#a37359", 0.54, 0.87],
    soil: ["247,171,94", "203,129,70"],
    coats: ["赭黃", "褐金", "煙褐"],
    minutes: 18,
    size: 0.5,
    head: 0.14,
    tail: -0.16,
    area: 6,
    incubation: 33,
    crest: 0.34,
  },
  盧佩龍: {
    care: ["植食 · 遊戲推測", "頭骨與食性仍不明。遊戲採用植物餐，飲水區旁宜留平地。"],
    grass: [148, 142, 78, 0.21, 0.32],
    bank: ["#697449", "#90613d", 0.48, 0.71],
    soil: ["217,165,96", "177,132,71"],
    coats: ["苔綠金帆", "琥珀帆", "灰綠帆"],
    minutes: 21,
    size: 0.48,
    head: 0.16,
    tail: -0.11,
    area: 7,
    incubation: 36,
    crest: 0.35,
  },
  基龍: {
    care: [
      "植食 · 推測取食陸生植物",
      "食臺供應植物，保留充足腹部與背帆活動空間。",
    ],
    grass: [126, 159, 73, 0.27, 0.26],
    bank: ["#798e43", "#906f48", 0.52, 0.8],
    soil: ["219,189,107", "181,151,72"],
    coats: ["橄欖金帆", "橘帆", "青帆"],
    minutes: 23,
    size: 0.47,
    head: 0.17,
    tail: -0.13,
    area: 8,
    incubation: 42,
    crest: 0.39,
  },
};
