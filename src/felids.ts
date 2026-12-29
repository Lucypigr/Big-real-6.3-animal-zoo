import data from "./felids.json" with { type: "json" };
export const felineModels = data.species;
export type Felid = keyof typeof felineModels;
export const felids = Object.keys(felineModels) as Felid[];
export const isFelid = (name: unknown): name is Felid =>
  typeof name === "string" && Object.hasOwn(felineModels, name);
import type { Adaptation } from "./foxes.ts";
export const prides: Record<Felid, Adaptation> = {
  虎: {
    care: [
      "肉食 · 大型有蹄類",
      "通常獨居，避免與草食性獵物共用場地。池岸留平坦飲水區，食臺與水源分開。",
    ],
    grass: [115, 148, 82, 0.212, 0.31],
    bank: ["#617736", "#897e48", 0.68, 0.91],
    soil: ["162,137,95", "184,158,106"],
    coats: ["橙底黑紋", "金底黑紋", "淺褐黑紋"],
    area: 8,
    gestation: 51,
    minutes: 27,
    size: 0.37,
    head: 0.192,
    tail: -0.137,
    lip: 1.359,
    eye: 0.145,
  },
  花豹: {
    care: [
      "肉食 · 小型有蹄類與哺乳動物",
      "擅長伏擊。與潛在獵物分隔，保持草地直通飲水岸，食臺要有補給路線。",
    ],
    grass: [138, 150, 75, 0.246, 0.26],
    bank: ["#7a884f", "#907441", 0.57, 0.8],
    soil: ["188,159,108", "171,149,97"],
    coats: ["金底玫瑰斑", "赭底玫瑰斑", "灰底玫瑰斑"],
    area: 6,
    gestation: 43,
    minutes: 22,
    size: 0.41,
    head: 0.182,
    tail: -0.156,
    lip: 1.329,
    eye: 0.125,
  },
  美洲獅: {
    care: [
      "肉食 · 鹿類及小型哺乳動物",
      "伏擊捕食，以長尾維持平衡。與鹿類分欄，留同高岸線供飲水。",
    ],
    grass: [142, 157, 94, 0.197, 0.34],
    bank: ["#72894e", "#887359", 0.61, 0.83],
    soil: ["175,141,96", "163,138,106"],
    coats: ["棕褐黑尾", "赤褐黑尾", "灰棕黑尾"],
    area: 7,
    gestation: 46,
    minutes: 23,
    size: 0.396,
    head: 0.196,
    tail: -0.139,
    lip: 1.336,
    eye: 0.128,
  },
  獵豹: {
    care: [
      "肉食 · 羚羊與小型哺乳動物",
      "草原追獵者。保留長條開闊草地、低草掩護和直通飲水岸的通道，與潛在獵物分欄。",
    ],
    grass: [171, 162, 85, 0.151, 0.19],
    bank: ["#988448", "#a3794c", 0.49, 0.78],
    soil: ["197,158,103", "202,177,116"],
    coats: ["金黃實斑", "琥珀實斑", "淺沙實斑"],
    area: 8,
    gestation: 44,
    minutes: 22,
    size: 0.38,
    head: 0.216,
    tail: -0.163,
    lip: 1.322,
    eye: 0.109,
  },
  雪豹: {
    care: [
      "肉食 · 岩羊與其他山地有蹄類",
      "偏好冷涼岩坡。坡腳要留平坦草地連接食臺與飲水岸，避免和羊、鹿共欄。",
    ],
    grass: [135, 143, 109, 0.165, 0.275],
    bank: ["#79826a", "#867763", 0.69, 0.8],
    soil: ["146,140,122", "167,156,135"],
    coats: ["銀灰環斑", "砂灰環斑", "煙灰環斑"],
    area: 7,
    gestation: 48,
    minutes: 24,
    size: 0.39,
    head: 0.188,
    tail: -0.18,
    lip: 1.34,
    eye: 0.134,
  },
};
