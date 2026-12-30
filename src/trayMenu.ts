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

export type Feed = "植物" | "魚料" | "顆粒";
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
        for (const n of near(p)) if (w.land[n].h === w.land[p].h) add(n);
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
