import { rigContract } from "./fauna.ts";
import { isBeakedGrazer } from "./ceratopsians.ts";
import { isGrazer } from "./equids.ts";
import { herbivore } from "./permian.ts";
import {
  accessRules,
  catalog,
  links,
  near,
  type Species,
  type World,
} from "./world.ts";

import { mealPrices, type Feed } from "./mealPrices.ts";
export type { Feed } from "./mealPrices.ts";
export function plantDiet(s: Species | undefined) {
  return (
    s === "佛羅里達紅腹龜" ||
    s === "洞熊" ||
    s === "亞洲黑熊" ||
    isGrazer(s) ||
    herbivore(s) ||
    isBeakedGrazer(s)
  );
}
export function feedFor(s: Species): Feed {
  return catalog[s].domain === "水生" ? "顆粒" : plantDiet(s) ? "植物" : "魚料";
}

// Visit a component once per movement rule and ration. Planting belongs to
// the habitat's oldest resident, but a tray serves everyone who can reach it.
export function trayMenus(w: World) {
  const seen = new Map<string, Set<number>>();
  const menus = new Map<number, Feed[]>();
  for (const a of w.animals) {
    const feed = feedFor(a.species);
    const key = catalog[a.species].domain + feed;
    let visited = seen.get(key);
    if (!visited) seen.set(key, (visited = new Set()));
    if (visited.has(a.p)) continue;
    const { allowed, fish } = accessRules(w, a);
    function add(p: number) {
      if (w.land[p].type !== "食臺") return;
      const menu = menus.get(p);
      if (!menu) menus.set(p, [feed]);
      else if (!menu.includes(feed)) menu.push(feed);
    }
    const todo = [a.p];
    visited.add(a.p);
    for (const p of todo) {
      if (fish) {
        for (const n of near(p, w)) if (w.land[n].h === w.land[p].h) add(n);
      } else add(p);
      for (const n of links(w, p)) {
        if (visited.has(n) || !allowed(w.land[n].type, n)) continue;
        visited.add(n);
        todo.push(n);
      }
    }
  }
  for (const menu of menus.values()) menu.sort();
  return menus;
}

export function approachingTray(w: World, a: World["animals"][number]) {
  if (a.action !== "覓食" || a.path.length > 1) return;
  const p = a.path[0] ?? a.p;
  if (catalog[a.species].domain === "水生") return accessRules(w, a).food(p);
  if (w.land[p].type === "食臺") return p;
}

// Ingredients are a game abstraction. A new rig must declare its menu.
// Families spanning diets deliberately have no shared fallback.
type Family = ReturnType<typeof rigContract>["family"];
const meals: Record<Family, string | null> = {
  aviary: "帶骨肉",
  school: "昆蟲魚糜",
  percid: "蝦蟲魚糜",
  koi: "水草蟲粒",
  fox: "肉果拼盤",
  equid: "禾草束",
  permian: null,
  sail: null,
  river: "鮮魚肉",
  catshark: "蝦蟹肉",
  cervid: "嫩枝草葉",
  ichthyosaur: "魚魷拼盤",
  pterosaur: "小魚",
  terrapin: null,
  ceratopsian: "嫩莖葉",
  dromaeosaur: "碎肉",
  plesiosaur: "魚貝肉",
  mosasaur: "魚魷拼盤",
  cetacean: "群游小魚",
  stegosaur: "低蕨葉",
  skate: "蝦貝肉",
  felid: "筋肉塊",
  bovid: "草本嫩葉",
  ankylosaur: "蕨葉束",
  bear: null,
  hadrosaur: "枝葉束",
  primate: "鮮果蟲粒",
  sauropod: "嫩枝蕨葉",
  elephant: "草葉樹皮",
};
const individual: Partial<Record<Species, string>> = {
  草魚: "嫩草顆粒",
  歐鯽: "藻蟲顆粒",
  楔齒龍: "小肉塊",
  切齒龍: "細肉條",
  櫛椎龍: "碎肉",
  基龍: "蕨葉嫩莖",
  異齒龍: "肉塊",
  盧佩龍: "嫩蕨葉",
  巴西龜: "水草小魚",
  錦龜: "水草蝦粒",
  鑽紋龜: "螺貝肉",
  北美地圖龜: "螺貝蟲粒",
  佛羅里達紅腹龜: "水草嫩葉",
  棕熊: "根果鮮魚",
  亞洲黑熊: "堅果蟲粒",
  洞熊: "根莖草葉",
  龍骨齒龍: "貝肉",
  哈斯特鷹: "大塊鮮肉",
  長毛象: "禾草莎草",
  日本獼猴: "堅果鮮果",
};
export function recipe({ species }: { species: Species }) {
  const name =
    individual[species] ?? meals[rigContract(catalog[species].asset).family];
  if (!name) throw Error("缺少加強餐配方 " + species);
  return { name, price: mealPrices[feedFor(species)] };
}
