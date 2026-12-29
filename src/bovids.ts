import data from "./bovids.json" with { type: "json" };
import type { Care } from "./equids.ts";
export const bovidModels = data.species;
export type Bovid = keyof typeof bovidModels;
export const bovids = Object.keys(bovidModels) as Bovid[];
export const isBovid = (s: unknown): s is Bovid =>
  typeof s === "string" && Object.hasOwn(bovidModels, s);
export function antelopes<T>(map: (s: Bovid) => T) {
  return Object.fromEntries(bovids.map((n) => [n, map(n)])) as Record<Bovid, T>;
}
export const steppe: Record<Bovid, Care> = {
  南非劍羚: {
    grass: [177, 161, 90, 0.21, 0.3],
    bank: ["#968951", "#aa7745", 0.68, 0.6],
    soil: ["226,185,115", "172,142,81"],
    coats: ["沙褐黑紋", "暖沙毛色", "霜灰毛色"],
    care: ["草食 · 禾草、草本與嫩葉", "留寬闊迴轉空間，長角個體分開供應乾草。"],
    area: 8,
    extraTray: true,
    gestation: 44,
    minutes: 21,
    size: 0.51,
    head: 0.19,
    tail: -0.22,
  },
  彎角劍羚: {
    grass: [182, 161, 90, 0.21, 0.31],
    bank: ["#968951", "#aa7745", 0.68, 0.61],
    soil: ["226,185,115", "172,142,81"],
    coats: ["乳白栗頸", "暖沙毛色", "霜灰毛色"],
    care: [
      "草食 · 禾草、草本與嫩葉",
      "草地保留飲水岸，分散設置乾草食臺，避免群體爭食。",
    ],
    area: 7,
    extraTray: true,
    gestation: 42,
    minutes: 20,
    size: 0.52,
    head: 0.19,
    tail: -0.23,
  },
  旋角羚: {
    grass: [187, 161, 90, 0.21, 0.32],
    bank: ["#968951", "#aa7745", 0.68, 0.62],
    soil: ["226,185,115", "172,142,81"],
    coats: ["淺棕白臀", "暖沙毛色", "霜灰毛色"],
    care: [
      "草食 · 禾草、草本與嫩葉",
      "維持乾燥開闊的活動區，兩岸預留飲水通道。",
    ],
    area: 8,
    extraTray: true,
    gestation: 40,
    minutes: 19,
    size: 0.53,
    head: 0.19,
    tail: -0.24,
  },
};
