import data from "./ichthyosaurs.json" with { type: "json" };
export const pelagicModels = data.species;
export type Ichthyosaur = keyof typeof pelagicModels;
export const ichthyosaurs = Object.keys(pelagicModels) as Ichthyosaur[];
export const isIchthyosaur = (name: unknown): name is Ichthyosaur =>
  typeof name === "string" && Object.hasOwn(pelagicModels, name);
export type MarineLife = {
  body: [number, number, number];
  care: [string, string];
  nursery: {
    minutes: number;
    size: number;
    head: number;
    tail: number;
    appetite: number;
    fin: number;
  };
  coats: string[];
  bank: [string, string, number, number];
  soil: [string, string];
  grass: number[];
  space: { area: number; line: number; pool: number; social: boolean };
  gestation: number;
  dive: number;
  depth: number;
  eye: number;
  naris: number;
};
// Durations in simulation units are balancing choices, not fossil evidence.
const torpedo: Record<Ichthyosaur, MarineLife> = {
  普通魚龍: {
    body: [0.152, 0.19, 0.07],
    care: [
      "海生肉食 · 小魚、頭足類",
      "以肺呼吸，請留相連水面，食臺設在同高池岸。寬前肢輔助轉向。",
    ],
    nursery: {
      minutes: 22,
      size: 0.43,
      head: 0.141,
      tail: -0.08,
      appetite: 0.169,
      fin: 0.081,
    },
    coats: ["青灰淡斑", "砂灰淡斑", "藍灰淡斑"],
    bank: ["#468089", "#a08455", 0.34, 0.69],
    soil: ["116,183,199", "175,153,116"],
    grass: [115, 134, 108, 0.19, 0.42],
    space: { area: 5, line: 4, pool: 0, social: false },
    gestation: 45,
    dive: 186,
    depth: 0.592,
    eye: 0.213,
    naris: 0.155,
  },
  狹翼魚龍: {
    body: [0.168, 0.216, 0.081],
    care: [
      "海生肉食 · 小魚、魷魚",
      "狹長前肢與深月牙尾適於巡游，保留長水道供浮升換氣。",
    ],
    nursery: {
      minutes: 24,
      size: 0.395,
      head: 0.138,
      tail: -0.063,
      appetite: 0.177,
      fin: 0.074,
    },
    coats: ["靛藍深背", "銅藍深背", "冷靛深背"],
    bank: ["#446a78", "#978d66", 0.29, 0.72],
    soil: ["129,154,182", "182,163,118"],
    grass: [113, 125, 98, 0.26, 0.28],
    space: { area: 5, line: 5, pool: 0, social: false },
    gestation: 48,
    dive: 232,
    depth: 0.651,
    eye: 0.186,
    naris: 0.135,
  },
  混魚龍: {
    body: [0.139, 0.183, 0.067],
    care: [
      "海生肉食 · 小魚及軟體動物",
      "低尾鰭配合較大的軀幹擺幅。留一片開闊的水面供換氣。",
    ],
    nursery: {
      minutes: 18,
      size: 0.382,
      head: 0.179,
      tail: -0.124,
      appetite: 0.148,
      fin: 0.089,
    },
    coats: ["橄欖橫斑", "赭黃橫斑", "灰綠橫斑"],
    bank: ["#698877", "#aa9662", 0.37, 0.62],
    soil: ["150,186,159", "204,179,114"],
    grass: [144, 162, 94, 0.23, 0.31],
    space: { area: 4, line: 4, pool: 0, social: false },
    gestation: 37,
    dive: 148,
    depth: 0.482,
    eye: 0.227,
    naris: 0.165,
  },
};
import { scullers, scullingModels } from "./mosasaurs.ts";
import { paddlers, paddleModels } from "./plesiosaurs.ts";
import { pods, cetaceanModels } from "./cetaceans.ts";
const reptiles = { ...pelagicModels, ...paddleModels, ...scullingModels };
export type MarineReptile = keyof typeof reptiles;
export const isMarineReptile = (name: unknown): name is MarineReptile =>
  typeof name === "string" && Object.hasOwn(reptiles, name);
export const marineModels = { ...reptiles, ...cetaceanModels };
export type AirBreather = keyof typeof marineModels;
export const pelagic = { ...torpedo, ...paddlers, ...scullers, ...pods };
export const isAirBreather = (name: unknown): name is AirBreather =>
  typeof name === "string" && Object.hasOwn(marineModels, name);
export function pelagicMap<T>(map: (p: MarineLife, n: AirBreather) => T) {
  return Object.fromEntries(
    (Object.keys(pelagic) as AirBreather[]).map((n) => [n, map(pelagic[n], n)]),
  ) as Record<AirBreather, T>;
}
export const surfaceTicks = 28;
