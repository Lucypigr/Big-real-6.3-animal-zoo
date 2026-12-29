import data from "./bears.json" with { type: "json" };
import type { Adaptation } from "./foxes.ts";
export const bearModels = data.species;
export type Bear = keyof typeof bearModels;
export const bears = Object.keys(bearModels) as Bear[];
export const isBear = (n: unknown): n is Bear =>
  typeof n === "string" && Object.hasOwn(bearModels, n);
export const ursids: Record<Bear, Adaptation> = {
  棕熊: {
    care: [
      "雜食 · 果實、根莖與魚類",
      "覓食範圍大，與鹿分欄，林緣保留同高飲水岸。",
    ],
    grass: [133, 158, 78, 0.23, 0.35],
    bank: ["#788846", "#895937", 0.61, 0.9],
    soil: ["156,129,88", "177,148,109"],
    coats: ["栗褐金背", "淺褐金背", "深棕銀背"],
    area: 8,
    gestation: 81,
    minutes: 30,
    size: 0.32,
    head: 0.22,
    tail: -0.1,
    lip: 1.565,
    eye: 0.146,
  },
  亞洲黑熊: {
    care: [
      "雜食 · 堅果、果實與昆蟲",
      "森林活動，留連通草地與平緩池岸，分開食臺避免爭食。",
    ],
    grass: [101, 145, 77, 0.28, 0.45],
    bank: ["#536a38", "#816745", 0.78, 0.93],
    soil: ["128,105,75", "164,131,91"],
    coats: ["黑底月斑", "栗黑月斑", "灰黑月斑"],
    area: 6,
    gestation: 74,
    minutes: 22,
    size: 0.35,
    head: 0.214,
    tail: -0.097,
    lip: 1.528,
    eye: 0.129,
  },
  洞熊: {
    care: [
      "偏植物食 · 根莖、草葉與果實",
      "史前推測重建，族群食性可能不同。保持獨立園舍和寬闊平坦池岸。",
    ],
    grass: [154, 146, 96, 0.16, 0.25],
    bank: ["#78854b", "#856d5a", 0.54, 0.79],
    soil: ["176,151,111", "194,163,122"],
    coats: ["灰褐厚毛", "赤褐厚毛", "暗褐厚毛"],
    area: 9,
    gestation: 89,
    minutes: 32,
    size: 0.3,
    head: 0.24,
    tail: -0.105,
    lip: 1.49,
    eye: 0.16,
  },
};
