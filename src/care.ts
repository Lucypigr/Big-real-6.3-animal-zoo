import { talonMap } from "./dromaeosaurs.ts";
import { scrubMap } from "./ceratopsians.ts";
import { shoalsMap } from "./terrapins.ts";
import { cliffMap } from "./pterosaurs.ts";
import { pelagicMap } from "./ichthyosaurs.ts";
import { network } from "./utilities.ts";
import { reefMap } from "./catsharks.ts";
import { den, burrows } from "./foxes.ts";
import { fossils, fern, isPermian } from "./permian.ts";
import { percidMap } from "./school.ts";
import { grazers, pasture } from "./equids.ts";
import { healthText } from "./journal.ts";
import { channel, forkReach } from "./channel.ts";
import { stock } from "./school.ts";
import {
  accessRules,
  links,
  edit,
  near,
  x,
  z,
  type Species,
  type World,
} from "./world.ts";

// Diet descriptions give context to a shared inventory unit. Gameplay
// checks use the same paths, shoreline heights and stock as the animals.
export const notes = {
  歐鯽: ["雜食 · 水草、底棲小蟲", "留出連通的淺水區和同高食臺，讓同伴分散覓食。"],
  草魚: ["植食 · 水草嫩葉", "成體長，留出長直水道與轉向空間，以水草顆粒供食。"],
  錦鯉: ["雜食 · 水草與小型無脊椎動物", "留一格空水道，讓同池個體輪流靠岸。"],
  ...fossils((n) => fern[n].care),
  ...stock("care"),
  ...percidMap((p) => p.care),
  ...reefMap((p) => p.care),
  ...cliffMap((p) => p.care),
  ...shoalsMap((p) => p.care),
  ...scrubMap((p) => p.care),
  ...talonMap((p) => p.care),
  ...pelagicMap((p) => p.care),
  密西西比短吻鱷: ["肉食 · 魚、龜與其他動物", "保留連通水池的淺灘與乾燥曬背地。"],
  古巴鱷: ["肉食 · 魚、龜與小型脊椎動物", "留出連通的乾地供上岸和移動，另設淺池。"],
  馬來長吻鱷: ["肉食 · 魚與其他脊椎動物", "保留相連水域、林蔭及可通往食臺的緩岸。"],
  澳洲淡水鱷: ["肉食 · 魚與水生無脊椎動物", "留出淡水淺岸與足夠的離水取食空間。"],
  灣鱷: ["肉食 · 魚與其他脊椎動物", "留出能走進池水的緩坡和乾燥的取食區。"],
  ...grazers((n) => pasture[n].care),
  ...den((n) => burrows[n].care),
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
  const { fish, allowed, food, drink, bank, landOnly } = accessRules(w, a);
  const cells = new Set([a.p]);
  let tray: number | undefined, empty: number | undefined;
  let water = fish;
  let shore: Shore | undefined, repair: Shore | undefined;
  for (const p of cells) {
    tray ??= food(p);
    empty ??= food(p, true);
    if (landOnly && (!shore || (shore.delta && !repair))) {
      const pond = bank(p);
      if (pond !== undefined) {
        const delta = w.land[pond].h - w.land[p].h;
        const site = { p, pond, delta };
        if (!shore || !delta) shore = site;
        if (delta && isPermian(a.species) && canLevel(w, site)) repair = site;
      }
    }
    water ||= !!shore || (!landOnly && drink(p));
    for (const n of links(w, p)) if (allowed(w.land[n].type, n)) cells.add(n);
  }
  if (!shore?.delta) repair = undefined;
  const residents = fish ? w.animals.filter((b) => cells.has(b.p)) : [];
  const fork = fish ? forkReach(cells, residents, a) : undefined;
  const reach = fish
    ? (fork ?? channel(cells, residents)?.range(a))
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
  if (w.utilities) {
    const grid = network(w)!;
    const ponds = [...cells].filter((p) => w.land[p].type === "池塘");
    if (ponds.some((p) => grid.byCell.get(p)?.issue))
      issues.push("淨水泵停機，至營運的「水電管網」檢查供應");
    if (ponds.some((p) => (w.utilities!.waterLoss[p] ?? 0) > 50))
      issues.push("水質不佳，請復供過濾，並治療受損個體");
  }
  const waterFault = issues.length > 0;
  if (a.weatherInjury) issues.push(a.weatherInjury.kind + "受傷，請至獸醫巡診的冷熱照護安排治療");
  if (a.waterInjury) issues.push("曾因水質受損，請至獸醫巡診的水質追蹤或手動治療");
  if (!water) issues.push("缺水，請接通可飲水的池岸");
  if (cutOff)
    issues.push(
      fork
        ? "岔池只剩一格空位，這尾魚到不了食臺。請擴池形成迴圈，或在可停靠區旁增設食臺。"
        : "單列水道無法超越同伴，請在可停靠區旁增設食臺",
    );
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
  const warning = shore?.delta && isPermian(a.species) ? " · 陡岸，宜整平" : "";
  const summary = [
    diet,
    "可達" +
      (fish ? "水域" : "棲地") +
      " " +
      cells.size +
      " 格 · 同種 " +
      peers +
      " 隻",
    station + (fish ? "" : water ? " · 可飲水" + warning : " · 無飲水點"),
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
    fork: !!fork,
    cutOff,
    summary,
    shore,
    repair,
    water,
    tray,
    stock,
    peers,
    space: cells.size,
    cells,
    issues,
    waterFault,
    diet,
  };
}

type Shore = { p: number; pond: number; delta: number };
// Never sever a walkable route or bridge a previously disconnected pen.
// edit() still owns occupancy, payment, navigation and construction events.
function canLevel(w: World, site: Shore) {
  const { p, pond } = site;
  const h = w.land[pond].h;
  return (
    w.land[p].type === "草地" &&
    !w.animals.some((a) => a.p === p || a.path[0] === p) &&
    near(p, w).every((n) => {
      const c = w.land[n];
      if (c.type === "池塘") return n === pond || Math.abs(c.h - h) <= 1;
      const linked = Math.abs(c.h - w.land[p].h) <= 1;
      const after = Math.abs(c.h - h) <= 1;
      return linked === after;
    })
  );
}
export function levelShore(w: World, a: World["animals"][number], site: Shore) {
  const next = care(w, a).repair;
  if (
    !next ||
    next.p !== site.p ||
    next.pond !== site.pond ||
    next.delta !== site.delta
  )
    return "水岸已變動，請重新查看";
  return edit(w, next.p, next.delta > 0 ? "升高" : "降低");
}
