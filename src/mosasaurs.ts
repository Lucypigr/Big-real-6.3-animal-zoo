import data from "./mosasaurs.json" with { type: "json" };
import type { MarineLife } from "./ichthyosaurs.ts";
export const scullingModels = data.species;
export type Mosasaur = keyof typeof scullingModels;
export const mosasaurs = Object.keys(scullingModels) as Mosasaur[];
export const isMosasaur = (name: unknown): name is Mosasaur =>
  typeof name === "string" && Object.hasOwn(scullingModels, name);
// Reconstructed traits; timing values refer only to simulated park time.
export const scullers: Record<Mosasaur, MarineLife> = {
  硬椎龍: {
    body: [0.176, 0.138, 0.081],
    care: [
      "海生肉食 · 魚類與頭足類",
      "細長軀幹帶動尾鰭側擺。保留長水道、開放水面與同高池岸的食臺。",
    ],
    nursery: {
      minutes: 25,
      size: 0.391,
      head: 0.156,
      tail: -0.093,
      appetite: 0.173,
      fin: 0.075,
    },
    coats: ["霧藍鞍斑", "沙灰鞍斑", "靛青鞍斑"],
    bank: ["#547b93", "#ab955e", 0.36, 0.64],
    soil: ["116,155,176", "192,161,119"],
    grass: [124, 146, 113, 0.224, 0.36],
    space: { area: 5, line: 5, pool: 0, social: false },
    gestation: 49,
    dive: 219,
    depth: 0.637,
    eye: 0.09,
    naris: 0.0601,
  },
  龍骨齒龍: {
    body: [0.193, 0.15, 0.066],
    care: [
      "海生肉食 · 貝類與小型無脊椎動物",
      "後齒短鈍，可能善於壓碎貝殼。讓食臺緊鄰淺岸並保留換氣水域。",
    ],
    nursery: {
      minutes: 19,
      size: 0.411,
      head: 0.173,
      tail: -0.114,
      appetite: 0.149,
      fin: 0.087,
    },
    coats: ["琥珀細斑", "土黃細斑", "灰褐細斑"],
    bank: ["#70927e", "#b19660", 0.37, 0.61],
    soil: ["144,170,141", "208,178,134"],
    grass: [153, 158, 116, 0.245, 0.33],
    space: { area: 4, line: 4, pool: 0, social: false },
    gestation: 38,
    dive: 167,
    depth: 0.541,
    eye: 0.0793,
    naris: 0.053,
  },
  磷酸鹽龍: {
    body: [0.159, 0.128, 0.068],
    care: [
      "海生肉食 · 小魚與烏賊",
      "眼眶大，視野向前重疊。留下無遮蔽水面與足夠轉身空間，食臺和池岸等高。",
    ],
    nursery: {
      minutes: 22,
      size: 0.404,
      head: 0.154,
      tail: -0.106,
      appetite: 0.162,
      fin: 0.094,
    },
    coats: ["青苔深背", "銅綠深背", "灰綠深背"],
    bank: ["#457e75", "#a09968", 0.32, 0.66],
    soil: ["122,167,162", "179,165,131"],
    grass: [113, 143, 108, 0.23, 0.3],
    space: { area: 5, line: 5, pool: 0, social: false },
    gestation: 43,
    dive: 193,
    depth: 0.596,
    eye: 0.096,
    naris: 0.0641,
  },
};
