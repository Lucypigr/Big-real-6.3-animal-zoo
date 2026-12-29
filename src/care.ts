import { fossils, fern } from "./permian.ts";
import { percidMap } from "./school.ts";
import { herd, pasture } from "./equids.ts";
import { healthText } from "./journal.ts";
import { channel } from "./channel.ts";
import { stock } from "./school.ts";
import { accessRules, links, x, z, type Species, type World } from "./world.ts";

// Diet descriptions give context to a shared inventory unit. Gameplay
// checks use the same paths, shoreline heights and stock as the animals.
const notes = {
  錦鯉: ["雜食 · 水草與小型無脊椎動物", "留一格空水道，讓同池個體輪流靠岸。"],
  ...fossils((n) => fern[n].care),
  ...stock("care"),
  ...percidMap((p) => p.care),
  灣鱷: ["肉食 · 魚與其他脊椎動物", "留出能走進池水的緩坡和乾燥的取食區。"],
  ...herd((n) => pasture[n].care),
  異齒龍: [
    "肉食 · 史前食性推定",
    "背帆高，留出開闊地。飲水岸與水面最多差一級。",
  ],
  黑鳶: ["肉食 · 小型動物與腐肉", "保留筆直、同高的草地供起降。"],
  白腹海鵰: ["肉食 · 魚與水鳥", "在水邊留同高的落腳處，方便降落與飲水。"],
  哈斯特鷹: [
    "肉食 · 大型鳥類，史前食性推定",
    "在食臺與飲水岸之間保留同高的起降空間。",
  ],
} satisfies Record<Species, [string, string]>;

export function care(w: World, a: World["animals"][number]) {
  const { fish, allowed, food, drink } = accessRules(w, a);
  const cells = new Set([a.p]);
  let tray: number | undefined, empty: number | undefined;
  let water = fish;
  for (const p of cells) {
    tray ??= food(p);
    empty ??= food(p, true);
    water ||= drink(p);
    for (const n of links(w, p)) if (allowed(w.land[n].type, n)) cells.add(n);
  }
  const reach = fish
    ? channel(
        cells,
        w.animals.filter((b) => cells.has(b.p)),
      )?.range(a)
    : undefined;
  const anyTray = tray ?? empty;
  if (reach) {
    tray = empty = undefined;
    for (const p of reach) {
      tray ??= food(p);
      empty ??= food(p, true);
    }
  }
  tray ??= empty;
  const cutOff = tray === undefined && anyTray !== undefined;
  const peers = w.animals.filter(
    (b) => b.id !== a.id && b.species === a.species && cells.has(b.p),
  ).length;
  const [diet, hint] = notes[a.species];
  const stock = tray === undefined ? 0 : w.land[tray].stock;
  const issues = [];
  if (!water) issues.push("缺水，請接通可飲水的池岸");
  if (cutOff) issues.push("單列水道無法超越同伴，請在可停靠區旁增設食臺");
  else if (tray === undefined)
    issues.push(fish ? "請在同高池岸加設食臺" : "請接通棲地與食臺");
  else if (!stock) issues.push("食臺已空，請補料");
  if (a.health < 100) issues.push("健康受損，先排除缺水或缺料");
  if (a.energy < 20) issues.push("體力偏低，留意休息");
  if (a.hunger > 90 || a.thirst > 90) issues.push("需求過高，健康正在下降");
  const station =
    tray === undefined
      ? "無可達食臺"
      : "食臺 (" + (x(tray) + 1) + "," + (z(tray) + 1) + ") · " + stock + " 份";
  const summary = [
    diet,
    "可達" +
      (fish ? "水域" : "棲地") +
      " " +
      cells.size +
      " 格 · 同種 " +
      peers +
      " 隻",
    station + (fish ? "" : water ? " · 可飲水" : " · 無飲水點"),
    "健康 " +
      healthText(a.health) +
      " · 飢餓 " +
      Math.round(a.hunger) +
      (fish ? "" : " · 口渴 " + Math.round(a.thirst)) +
      " · 體力 " +
      Math.round(a.energy),
    issues.length ? issues.join("\n") : hint,
  ].join("\n");
  return {
    reach,
    cutOff,
    summary,
    water,
    tray,
    stock,
    peers,
    space: cells.size,
    cells,
    issues,
    diet,
  };
}
