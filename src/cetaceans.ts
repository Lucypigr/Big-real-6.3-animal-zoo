import data from "./cetaceans.json" with { type: "json" };
import type { MarineLife } from "./ichthyosaurs.ts";
export const cetaceanModels = data.species;
export type Cetacean = keyof typeof cetaceanModels;
export const cetaceans = Object.keys(cetaceanModels) as Cetacean[];
export const isCetacean = (name: unknown): name is Cetacean =>
  typeof name === "string" && Object.hasOwn(cetaceanModels, name);
// Care timing and habitat space are gameplay assumptions, not husbandry advice.
export const pods: Record<Cetacean, MarineLife> = {
  港灣鼠海豚: {
    body: [0.167, 0.176, 0.077],
    care: [
      "海生肉食 · 小型群游魚與魷魚",
      "請在同高池岸提供魚食。三角背鰭與短吻容易辨識，保持水面開放以便頭頂呼吸孔換氣。",
    ],
    nursery: {
      minutes: 20,
      size: 0.443,
      head: 0.114,
      tail: -0.089,
      appetite: 0.161,
      fin: 0.051,
    },
    coats: ["灰黑細斑", "暖灰細斑", "冷灰細斑"],
    bank: ["#577d8a", "#a5966d", 0.37, 0.66],
    soil: ["132,168,185", "176,154,118"],
    grass: [114, 144, 102, 0.224, 0.34],
    space: { area: 5, line: 5, pool: 0, social: false },
    gestation: 46,
    dive: 156,
    depth: 0.511,
    eye: 0.102,
    naris: 0.153,
  },
  黑白海豚: {
    body: [0.149, 0.164, 0.061],
    care: [
      "海生肉食 · 魚類與頭足類",
      "同種群體共同生活，水平尾葉上下拍動。留相連泳道和換氣水面，食臺置於同高池岸。",
    ],
    nursery: {
      minutes: 21,
      size: 0.476,
      head: 0.123,
      tail: -0.101,
      appetite: 0.169,
      fin: 0.063,
    },
    coats: ["黑白雙色", "暖白雙色", "銀白雙色"],
    bank: ["#527d92", "#9b957d", 0.34, 0.61],
    soil: ["135,169,185", "184,164,132"],
    grass: [138, 155, 111, 0.206, 0.37],
    space: { area: 5, line: 5, pool: 0, social: true },
    gestation: 48,
    dive: 172,
    depth: 0.495,
    eye: 0.119,
    naris: 0.173,
  },
  赫氏矮海豚: {
    body: [0.181, 0.156, 0.083],
    care: [
      "海生肉食 · 小魚與烏賊",
      "背鰭圓弧，常結伴巡游。保留同種同伴、開放水面與水域旁的平坦食臺。",
    ],
    nursery: {
      minutes: 22,
      size: 0.455,
      head: 0.136,
      tail: -0.096,
      appetite: 0.154,
      fin: 0.072,
    },
    coats: ["銀灰白腹", "褐灰白腹", "藍灰白腹"],
    bank: ["#586d81", "#a18862", 0.35, 0.64],
    soil: ["126,155,179", "181,161,123"],
    grass: [117, 150, 105, 0.228, 0.31],
    space: { area: 5, line: 5, pool: 0, social: true },
    gestation: 51,
    dive: 138,
    depth: 0.469,
    eye: 0.111,
    naris: 0.154,
  },
};
