// Fictional sampling locations. The field notes describe the substrate,
// not a real-world occurrence or a taxonomic identification.
const beds = [
  [
    [
      "圓礫層",
      "支流沖出一段骨片。包裹骨片的岩塊裡，大小不一的石子都磨圓了。",
      "古河道急流能搬動粗礫。",
    ],
    [
      "交錯砂層",
      "足印斷在河岸。斷面可見一束束斜紋，手套上還沾著細小砂粒。",
      "移動的沙洲會留下斜向層理。",
    ],
    [
      "細泥層",
      "乾裂的足跡板在谷底露出，板背質地細滑，幾乎看不見顆粒。",
      "平靜的漫灘能留住細泥。",
    ],
  ],
  [
    [
      "角礫層",
      "山腳發現的碎片夾在尖銳石塊之間，稜角都還完整。",
      "近源崩落的碎石未經長途磨圓。",
    ],
    [
      "火山灰層",
      "岩壁上的翼痕被一條淡色粉帶截斷，放大鏡下可見破碎的玻璃屑。",
      "火山灰中可含細小的玻璃碎屑。",
    ],
    [
      "薄頁岩",
      "翼膜印痕沿平行裂面延伸，岩片薄得像一疊書頁。",
      "細緻的頁理可能保存輪廓。",
    ],
  ],
  [
    [
      "貝殼層",
      "退潮後翻出半枚脊椎，周邊有密集的弧形碎殼和扇形紋。",
      "浪帶常把破碎的硬殼聚在一起。",
    ],
    [
      "波紋砂層",
      "石板上的線索沿一排規律起伏的砂脊延伸。",
      "往復水流可在砂床形成波痕。",
    ],
    [
      "黑泥岩",
      "水下崖壁露出深色細紋，魚鱗壓痕附近沒有粗粒，岩片呈炭黑色。",
      "富含有機質的細泥沉積可呈深色。",
    ],
  ],
] as const;
export const trialFee = 35;
export const trialTicks = 20;
export function sectionFor(seed: number, attempt: number, site: number) {
  // Independent of the success roll. Vary both the target and the order.
  const h = Math.imul(seed ^ (attempt * 31 + site), 0x45d9f3b) >>> 0;
  const target = (h ^ (h >>> 16)) >>> 0;
  const kind = target % 3,
    start = (target >>> 8) % 3,
    step = 1 + ((target >>> 15) % 2);
  const order = [0, 1, 2].map((i) => (start + step * i) % 3);
  const layers = order.map((i) => beds[site][i][0]);
  const [, clue, reason] = beds[site][kind];
  return { layers, order, clue, reason, answer: order.indexOf(kind) };
}
export function reading(
  seed: number,
  attempt: number,
  site: number,
  row: number,
) {
  const { layers, answer, reason } = sectionFor(seed, attempt, site);
  return (
    "試掘" +
    layers[row] +
    " · " +
    (answer === row ? "線索吻合" : "未吻合，目標為" + layers[answer]) +
    "。" +
    reason
  );
}
