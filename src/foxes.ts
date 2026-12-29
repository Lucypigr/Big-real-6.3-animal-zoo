import data from "./foxes.json" with { type: "json" };
const stock = data.species;
export type Fox = keyof typeof stock;
export const foxes = Object.keys(stock) as Fox[];
export function isFox(n: unknown): n is Fox {
  return typeof n === "string" && Object.hasOwn(stock, n);
}
import { felineModels, prides } from "./felids.ts";
const digitigrades = { ...stock, ...felineModels };
type Digitigrade = keyof typeof digitigrades;
export function isDigitigrade(n: unknown): n is Digitigrade {
  return typeof n === "string" && Object.hasOwn(digitigrades,n);
}
import { bearModels, isBear, ursids } from "./bears.ts";
const denStock={...digitigrades,...bearModels};
type DenMammal = keyof typeof denStock;
export function isDenMammal(n: unknown):n is DenMammal {
  return isDigitigrade(n) || isBear(n);
}
export function den<T>(fn: (n: DenMammal) => T) {
  return Object.fromEntries((Object.keys(denStock) as DenMammal[]).map((n) => [n, fn(n)])) as Record<DenMammal, T>;
}
export const vulpines = Object.fromEntries(foxes.map(n=>[n,{ ...stock[n], domain:"陸地" }])) as {
  [K in Fox]: (typeof stock)[K] & {domain:"陸地"}
};
export function foxSize(n: unknown) {
  if (n === "雪豹") return felineModels[n].length / 4; // Extra tail length in the bind pose.
  return isBear(n) ? bearModels[n].length/2.94 : isDigitigrade(n) ? digitigrades[n].length / 3.65 : 1;
}
export type Adaptation = {
  care: [string, string];
  grass: number[];
  bank: [string, string, number, number];
  soil: [string, string];
  coats: string[];
  area: number;
  gestation: number;
  minutes: number;
  size: number;
  head: number;
  tail: number;
  lip: number;
  eye: number;
};
const dens: Record<Fox, Adaptation> = {
  赤狐: {
    care: [
      "雜食 · 小型獵物、昆蟲和漿果",
      "偏好林緣草叢，池塘旁請留同高飲水岸。",
    ],
    grass: [132, 159, 74, 0.25, 0.19],
    bank: ["#749349", "#4f7443", 0.68, 0.9],
    soil: ["198,159,102", "175,135,82"],
    coats: ["赤褐", "金赤", "深褐"],
    area: 5,
    gestation: 26,
    minutes: 15,
    size: 0.51,
    head: 0.21,
    tail: -0.27,
    lip: 1.45,
    eye: 0.131,
  },
  北極狐: {
    care: [
      "雜食 · 旅鼠、鳥卵和魚類",
      "厚冬毛與短耳可減少散熱，池塘旁請留同高飲水岸。",
    ],
    grass: [148, 161, 115, 0.128, 0.39],
    bank: ["#888c5a", "#58684d", 0.35, 0.62],
    soil: ["182,166,143", "157,141,128"],
    coats: ["雪白", "霜灰", "藍灰"],
    area: 5,
    gestation: 28,
    minutes: 14,
    size: 0.56,
    head: 0.18,
    tail: -0.22,
    lip: 1.37,
    eye: 0.151,
  },
};
export const burrows = { ...dens, ...prides, ...ursids };
