import data from "./plesiosaurs.json" with { type: "json" };
import type { MarineLife } from "./ichthyosaurs.ts";
export const paddleModels = data.species;
export type Plesiosaur = keyof typeof paddleModels;
export const plesiosaurs = Object.keys(paddleModels) as Plesiosaur[];
export const isPlesiosaur = (name: unknown): name is Plesiosaur =>
  typeof name === "string" && Object.hasOwn(paddleModels, name);
// Dives, nursery proportions, palette and management needs are game parameters.
export const paddlers: Record<Plesiosaur, MarineLife> = {
  蛇頸龍: {
    body: [0.175, 0.16, -0.012],
    care: [
      "海生肉食 · 魚與小型頭足類",
      "前後鰭交替拍水。預留相連長水道供轉向與換氣，在同高的池岸補魚。",
    ],
    nursery: {
      minutes: 26,
      size: 0.431,
      head: 0.185,
      tail: -0.122,
      appetite: 0.173,
      fin: 0.056,
    },
    coats: ["松石雲斑", "沙褐雲斑", "深海雲斑"],
    bank: ["#498d83", "#9b9264", 0.31, 0.66],
    soil: ["124,178,182", "185,159,106"],
    grass: [128, 151, 97, 0.22, 0.34],
    space: { area: 5, line: 5, pool: 0, social: false },
    gestation: 51,
    dive: 242,
    depth: 0.694,
    eye: 0.0453,
    naris: 0.031,
  },
  海洋龍: {
    body: [0.161, 0.187, 0.016],
    care: [
      "海生肉食 · 小魚與軟體動物",
      "頭大頸短，後鰭寬長，請讓兩岸留有換氣空間。",
    ],
    nursery: {
      minutes: 20,
      size: 0.414,
      head: 0.168,
      tail: -0.1,
      appetite: 0.153,
      fin: 0.061,
    },
    coats: ["黃銅橫帶", "黃土橫帶", "石灰橫帶"],
    bank: ["#648380", "#aa9a5d", 0.32, 0.61],
    soil: ["152,163,126", "191,163,108"],
    grass: [133, 142, 104, 0.18, 0.37],
    space: { area: 4, line: 4, pool: 0, social: false },
    gestation: 41,
    dive: 163,
    depth: 0.502,
    eye: 0.062,
    naris: 0.0423,
  },
  絲萊龍: {
    body: [0.151, 0.179, 0.002],
    care: [
      "海生肉食 · 小魚及魷魚",
      "狹長槳肢在水下划動。讓池岸與食臺相鄰，水面保持開放。",
    ],
    nursery: {
      minutes: 24,
      size: 0.421,
      head: 0.171,
      tail: -0.096,
      appetite: 0.166,
      fin: 0.069,
    },
    coats: ["藍灰披肩", "銅褐披肩", "淡靛披肩"],
    bank: ["#548496", "#948865", 0.33, 0.68],
    soil: ["136,168,188", "165,153,137"],
    grass: [117, 138, 111, 0.24, 0.33],
    space: { area: 5, line: 5, pool: 0, social: false },
    gestation: 47,
    dive: 213,
    depth: 0.666,
    eye: 0.0488,
    naris: 0.0333,
  },
  小鎖龍: {
    body: [0.158, 0.153, -0.015],
    care: [
      "海生肉食 · 小魚、頭足類",
      "頸長、前鰭細長。保持長水道通暢，留出展鰭轉向和浮升的空間。",
    ],
    nursery: {
      minutes: 27, size: 0.418, head: 0.196, tail: -0.112,
      appetite: 0.18, fin: 0.064,
    },
    coats: ["靛青橫帶", "銀藍橫帶", "赭灰橫帶"],
    bank: ["#407886", "#a29774", 0.34, 0.65],
    soil: ["117,166,185", "172,146,104"],
    grass: [122, 139, 91, 0.21, 0.32],
    space: { area: 5, line: 5, pool: 0, social: false },
    gestation: 53,
    dive: 251,
    depth: 0.705,
    eye: 0.0419,
    naris: 0.0286,
  },
  始蛇頸龍: {
    body: [0.169, 0.19, 0.009],
    care: [
      "海生肉食 · 小魚、軟體動物",
      "前後鰭較寬，浮升頻繁。請將食臺設在同高水岸，保持池面連通。",
    ],
    nursery: {
      minutes: 22, size: 0.407, head: 0.178, tail: -0.093,
      appetite: 0.159, fin: 0.072,
    },
    coats: ["橄欖淡斑", "砂黃淡斑", "墨綠淡斑"],
    bank: ["#548573", "#ac915d", 0.32, 0.64],
    soil: ["149,168,123", "185,149,111"],
    grass: [138, 161, 101, 0.23, 0.36],
    space: { area: 4, line: 5, pool: 0, social: false },
    gestation: 44,
    dive: 187,
    depth: 0.58,
    eye: 0.0505,
    naris: 0.0345,
  },
};
