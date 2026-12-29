import {primateMap,isPrimate,troops,type Primate} from "./primates.ts";
import {sauropodModels,sauropodMap,isSauropod,longNecks,type Sauropod} from "./sauropods.ts";
import {elephantModels,elephantMap,isElephant,pachyderms,type Elephant} from "./elephants.ts";
import deer from "./cervids.json" with { type: "json" };
import data from "./equids.json" with { type: "json" };
const models = data.species;
export type Equid = keyof typeof models;
export const equids = Object.keys(models) as Equid[];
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
export type Care = {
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
import {antelopes,isBovid,bovidModels,steppe,type Bovid} from "./bovids.ts";
type Deer = keyof typeof deer.species;
export const cervids = Object.keys(deer.species) as Deer[];
export function isCervid(name: unknown): name is Deer {
  return typeof name === "string" && Object.hasOwn(deer.species, name);
}
export function stags<T>(map: (name: Deer) => T) {
  return Object.fromEntries(cervids.map((n) => [n, map(n)])) as Record<Deer, T>;
}
export const cervidModels = stags((n) => ({
  ...deer.species[n],
  domain: "陸地" as const,
}));
export const deerSize = (name: unknown) =>
  isSauropod(name) ? sauropodModels[name].length/11 : isElephant(name) ? elephantModels[name].length/5.9 : isCervid(name) ? cervidModels[name].length / 2.4 : isBovid(name) ? bovidModels[name].length / 2.4 : 1;
// Includes mixed-diet groups sharing terrestrial feeding and social behaviour.
export function isGrazer(name: unknown): name is Equid | Deer | Bovid | Elephant | Sauropod | Primate {
  return isEquid(name) || isCervid(name) || isBovid(name) || isElephant(name) || isSauropod(name) || isPrimate(name);
}
export function grazers<T>(map: (name: Equid | Deer | Bovid | Elephant | Sauropod | Primate) => T) {
  return { ...herd(map), ...stags(map), ...antelopes(map), ...elephantMap(map), ...sauropodMap(map), ...primateMap(map) };
}
export const pasture: Record<Equid | Deer | Bovid | Elephant | Sauropod | Primate, Care> = {
  ...steppe, ...pachyderms, ...longNecks, ...troops,
  梅花鹿: {
    care: ["草食 · 禾草、嫩枝與葉", "保留林緣草地與飲水岸，分設兩處乾草食臺。"],
    grass: [158, 173, 91, 0.31, 0.48],
    bank: ["#7a9a4d", "#a18e65", 0.64, 0.57],
    soil: ["211,201,120", "150,163,73"],
    coats: ["赤褐白點", "暖栗白點", "淡褐白點"],
    extraTray: true,
    area: 7,
    gestation: 38,
    minutes: 19,
    size: 0.51,
    head: 0.19,
    tail: -0.26,
  },
  印度花鹿: {
    care: ["草食 · 嫩草與灌木葉", "留出群鹿活動的開闊草地，飲水岸需保持暢通。"],
    grass: [176, 166, 76, 0.39, 0.56],
    bank: ["#8f9b4d", "#bd9957", 0.66, 0.6],
    soil: ["226,192,125", "178,163,72"],
    coats: ["棕紅花斑", "深栗花斑", "淺栗花斑"],
    area: 8,
    gestation: 40,
    minutes: 18,
    size: 0.52,
    head: 0.2,
    tail: -0.23,
  },
  白尾鹿: {
    care: [
      "草食 · 嫩梢、落果與草本",
      "在掩蔽物間預留通道，維持飲水與取食空間。",
    ],
    grass: [140, 162, 88, 0.26, 0.66],
    bank: ["#78924a", "#a18759", 0.62, 0.72],
    soil: ["195,194,116", "143,156,69"],
    coats: ["灰棕白尾", "暖褐白尾", "灰褐白尾"],
    area: 9,
    gestation: 34,
    minutes: 20,
    size: 0.49,
    head: 0.21,
    tail: -0.27,
  },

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
