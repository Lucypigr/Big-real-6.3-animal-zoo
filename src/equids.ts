import data from "./equids.json" with { type: "json" };
const models = data.species;
export type Equid = keyof typeof models;
export const equids = Object.keys(models) as Equid[];
const assets = new Set(equids.map((name) => models[name].asset));
export function isEquidAsset(key: string) {
  return assets.has(key);
}
export function isEquid(name: unknown): name is Equid {
  return typeof name === "string" && Object.hasOwn(models, name);
}
export function herd<T>(map: (name: Equid) => T) {
  return Object.fromEntries(equids.map((name) => [name, map(name)])) as Record<
    Equid,
    T
  >;
}
export const equidModels = herd((name) => ({
  ...models[name],
  domain: "陸地" as const,
}));
type Care = {
  care: [string, string];
  grass: number[];
  bank: [string, string, number, number];
  soil: [string, string];
  coats: string[];
  extraTray?: boolean;
  area: number;
  gestation: number;
  minutes: number;
  size: number;
  head: number;
  tail: number;
};
export const pasture: Record<Equid, Care> = {
  普氏野馬: {
    care: [
      "草食 · 牧草與禾本科植物",
      "保留開闊草地、飲水岸與同伴，食臺供應乾草。",
    ],
    grass: [181, 159, 77, 0.31, 0.53],
    bank: ["#939843", "#a68454", 0.66, 0.66],
    soil: ["255,209,134", "209,163,64"],
    coats: ["沙黃", "麥褐", "淡沙黃"],
    area: 7,
    gestation: 46,
    minutes: 24,
    size: 0.59,
    head: 0.17,
    tail: -0.29,
  },
  平原斑馬: {
    care: ["草食 · 高草與嫩芽", "保留群體活動的開闊草地，分開設置乾草食臺。"],
    grass: [194, 169, 89, 0.36, 0.58],
    bank: ["#a2a352", "#b89461", 0.65, 0.66],
    soil: ["249,214,139", "215,172,79"],
    coats: ["暖白闊紋", "米白闊紋", "銀白闊紋"],
    area: 8,
    gestation: 45,
    minutes: 22,
    size: 0.57,
    head: 0.18,
    tail: -0.26,
  },
  格氏斑馬: {
    care: [
      "草食 · 粗草與灌木嫩葉",
      "留出較大的活動範圍，讓個體可分散取食與飲水。",
    ],
    grass: [191, 154, 73, 0.22, 0.68],
    bank: ["#9c9444", "#b08252", 0.68, 0.69],
    soil: ["255,210,134", "210,149,62"],
    coats: ["白腹細紋", "象牙細紋", "霜白細紋"],
    area: 10,
    gestation: 49,
    minutes: 25,
    size: 0.56,
    head: 0.19,
    tail: -0.32,
  },
  山斑馬: {
    extraTray: true,
    care: [
      "草食 · 山地禾草",
      "在坡地間留平緩通道，讓群體抵達飲水岸與乾草食臺。",
    ],
    grass: [157, 162, 76, 0.23, 0.4],
    bank: ["#819248", "#a3845b", 0.64, 0.67],
    soil: ["226,196,147", "190,144,90"],
    coats: ["格狀臀紋", "褐色臀紋", "灰白臀紋"],
    area: 8,
    gestation: 47,
    minutes: 23,
    size: 0.6,
    head: 0.16,
    tail: -0.28,
  },
};
