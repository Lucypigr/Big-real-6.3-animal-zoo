import { catalog, edit, gate, near, route, type World } from "./world.ts";
import { crewRoute } from "./staffRoad.ts";
import { openLedger } from "./finance.ts";
import { location } from "./plots.ts";

// The channel is a barrier for all regular routing. Only the incident's
// swimmer owns the two reserved steps through the lifted screen.
export type Sluice = {
  inside: number;
  door: number;
  outside: number;
  post: number;
  access?: number;
};
export function validSluice(w: World, l: Sluice) {
  if (
    !l ||
    ![l.inside, l.door, l.outside, l.post].every(
      (n) => Number.isInteger(n) && !!w.land[n],
    )
  )
    return false;
  const { inside, door, outside, post } = l;
  const access = l.access ?? post;
  if (
    l.access !== undefined &&
    (!Number.isInteger(access) ||
      w.land[access]?.type !== "工作門" ||
      access * 2 !== door + post ||
      !near(access, w).includes(post))
  )
    return false;
  if (
    w.land[post].h !== w.land[inside].h ||
    inside === outside ||
    inside + outside !== 2 * door ||
    ![inside, outside, access].every(
      (n) => near(door, w).includes(n) && w.land[n].h === w.land[door].h,
    )
  )
    return false;
  if (
    w.land[door].type !== "圍欄" ||
    w.land[post].type !== "步道" ||
    w.land[inside].type !== "池塘" ||
    w.land[outside].type !== "池塘" ||
    !crewRoute(w, gate, (p) => p === post)
  )
    return false;
  if (near(outside, w).some((p) => w.land[p].type === "池塘")) return false;
  const e = w.watch?.incident;
  return !w.animals.some(
    (a) =>
      [a.p, ...a.path].some((p) => p === door || p === outside) &&
      !(
        e?.id === a.id &&
        e.door === door &&
        ["越界", "隔離", "引導"].includes(e.stage) &&
        catalog[a.species].domain === "水生"
      ),
  );
}
export function guardSluice(w: World, p: number, tool: string) {
  const l = w.watch?.sluice;
  if (!l || tool === "治療") return false;
  if (p === l.outside || p === l.door || p === l.post || p === l.access)
    return true;
  if (p === l.inside && (tool === "拆除" || tool === "棧橋")) return true;
  return tool === "池塘" && near(l.outside, w).includes(p);
}
export function joins(w: World, start: number, inside: number) {
  return (
    w.land[start].type === "池塘" &&
    !!route(
      w,
      start,
      true,
      (p) => p === inside,
      (t, n) => t === "池塘" && w.land[n].h === w.land[start].h,
    )
  );
}
export type Plan = {
  site: Sluice;
  cost: number;
  change: boolean;
  world: World;
};
export function layouts(w: World) {
  const plans: Plan[] = [];
  const s = w.watch;
  if (!s || s.incident || s.sluice) return plans;
  const origins = w.animals
    .filter((a) => catalog[a.species].domain === "水生")
    .map((a) => a.p);
  if (!origins.length) return plans;
  for (const [inside, c] of w.land.entries()) {
    if (c.type !== "池塘" || !origins.some((p) => joins(w, p, inside)))
      continue;
    for (const door of near(inside, w)) {
      const outside = 2 * door - inside;
      if (
        !near(door, w).includes(outside) ||
        [door, outside].some(
          (n) => w.land[n].type !== "草地" || w.land[n].h !== c.h,
        ) ||
        near(outside, w).some((n) => w.land[n].type === "池塘")
      )
        continue;
      for (const post of near(door, w)) {
        if (post === inside || post === outside || w.land[post].h !== c.h)
          continue;
        const site: Sluice = { inside, door, outside, post };
        const kind = w.land[post].type,
          change = kind === "圍欄";
        if (kind === "工作門") {
          site.access = post;
          site.post = post * 2 - door;
          if (
            !near(post, w).includes(site.post) ||
            w.land[site.post].type !== "步道"
          )
            continue;
        } else if (kind !== "步道" && kind !== "草地" && !change) continue;
        if (
          !near(post, w).some((q) =>
            ["步道", "入口", "觀景臺", "茶屋", "驛站", "員工道"].includes(
              w.land[q].type,
            ),
          )
        )
          continue;
        const next = structuredClone(w);
        openLedger(next);
        if (
          (change && edit(next, post, "拆除")) ||
          (kind !== "步道" && kind !== "工作門" && edit(next, post, "步道")) ||
          edit(next, door, "圍欄") ||
          edit(next, outside, "池塘")
        )
          continue;
        if (!validSluice(next, site)) continue;
        next.watch!.sluice = site;
        plans.push({ site, world: next, cost: w.cash - next.cash, change });
      }
    }
  }
  return plans.sort((a, b) => a.cost - b.cost);
}
export function removeSluice(w: World): { error: string; world?: World } {
  const s = w.watch,
    l = s?.sluice;
  if (!l || s?.incident || s?.officer.job === l.door)
    return { error: "請等救援或巡查結束" };
  const next = structuredClone(w);
  delete next.watch!.sluice;
  const error = edit(next, l.outside, "拆除") || edit(next, l.door, "拆除");
  return error ? { error } : { error: "", world: next };
}
export function address(l: Sluice) {
  return (
    "主池 " +
    location(l.inside) +
    " → 水閘 " +
    location(l.door) +
    " → 緩衝池 " +
    location(l.outside) +
    " · 岸站 " +
    location(l.post)
  );
}
