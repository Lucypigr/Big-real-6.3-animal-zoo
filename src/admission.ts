import { penPlan } from "./penPlan.ts";
import { pondPlan } from "./pondPlan.ts";
import { pitch } from "./terrain.ts";
import { catalog, edit, x, z, type Species, type World } from "./world.ts";
import { begin, familySpace } from "./family.ts";
import { room } from "./population.ts";
import { assess } from "./welfare.ts";
import { location } from "./plots.ts";

export type Party = "雌" | "雄" | "一對";

// Use the same purchase, occupancy and accounting rules as individual taps.
// The live park never receives a first purchase if the second one fails.
export function admission(
  w: World,
  species: Species,
  site: number,
  party: Party,
  side?: number,
  second?: number,
) {
  const pair = party === "一對";
  const issue = room(w, species, pair ? 2 : 1);
  if (issue) return { issue };
  let next = structuredClone(w);
  const error = edit(next, site, species, false, party === "雄" ? "雄" : "雌");
  if (error) return { issue: error };
  let first = next.animals.at(-1)!;
  const places = [site];
  if (pair) {
    if (next.cash < catalog[species].cost)
      return { issue: "第二隻資金不足，可改選單隻" };
    // care's flood is ordered by walking/swimming distance. Don't occupy
    // a tray or another habitat to make a second placement succeed.
    const report = assess(next, first);
    let peer: number | undefined;
    if (
      second !== undefined &&
      (!report.info.cells.has(second) || second === site)
    )
      return { issue: "第二個落腳處必須在同一活動區" };
    // Long adults can intersect when spawned nose to tail on adjacent
    // cells. Keep walking order within each group and preserve explicit sites.
    let choices: Iterable<number> = second === undefined ? report.info.cells : [second];
    const model = catalog[species];
    if (second === undefined && model.domain === "陸地" && model.length > pitch) {
      const clear: number[] = [], close: number[] = [];
      for (const q of choices) {
        const gap = pitch * Math.hypot(x(q) - x(site), z(q) - z(site));
        (gap >= model.length ? clear : close).push(q);
      }
      choices = clear.concat(close);
    }
    for (const q of choices) {
      const tile = next.land[q].type;
      if (q === site || (tile !== "草地" && tile !== "池塘")) continue;
      if (!edit(next, q, species, false, "雄")) {
        peer = q;
        break;
      }
    }
    if (peer === undefined)
      return { issue: "同區沒有第二個可用落腳處，請擴建或改選單隻" };
    places.push(peer);
  }
  const expansion: number[] = [];
  const wall: number[] = [];
  const purchase = w.cash - next.cash;
  if (side !== undefined) {
    if (!Number.isInteger(side) || side < 0 || side > 3)
      return { issue: "請選擇有效岸向" };
    // Place both residents before planning. The expanded pond must not
    // change the second placement or consume an extra breeding reservation.
    const pond =
      catalog[species].domain === "陸地"
        ? penPlan(next, first.id, side)
        : pondPlan(next, first.id, side, "residents");
    if (!pond.next) return { issue: pond.issue };
    next = pond.next;
    if ("wall" in pond && pond.wall) wall.push(...pond.wall);
    expansion.push(...pond.cells);
    first = next.animals[w.animals.length];
  }
  const report = assess(next, first);
  const added = next.animals.slice(w.animals.length);
  const warnings = new Set(report.issues);
  if (pair)
    for (const warning of assess(next, added[1]).issues) warnings.add(warning);
  // Narrow channels can strand an existing swimmer despite the new
  // arrivals having access to a tray.
  for (const resident of next.animals.slice(0, w.animals.length)) {
    if (!report.info.cells.has(resident.p)) continue;
    const prior = assess(
      w,
      w.animals.find((a) => a.id === resident.id)!,
    );
    const after = assess(next, resident);
    for (const warning of after.issues)
      if (!prior.issues.includes(warning) && !warnings.has(warning))
        warnings.add(resident.species + " " + resident.id + " · " + warning);
  }
  const family = pair ? familySpace(next, first, report) : undefined;
  const lines = [
    species +
      " · " +
      (pair ? "雌雄各一隻" : party + "性成體") +
      " · " +
      places.map(location).join("、"),
    "費用 $" + (w.cash - next.cash) + " · 餘額 $" + next.cash,
    "活動區 " +
      report.space +
      " 格 · 含原住與預留需 " +
      report.reserved +
      " 格",
    "可達食臺庫存 " +
      report.info.stock +
      " 份 · " +
      (catalog[species].domain === "水生"
        ? "水棲"
        : report.info.water
          ? "可飲水"
          : "缺水"),
  ];
  for (const [label, value] of report.rows) {
    if (["同高直線草地", "直線水道", "水陸配置", "攀爬空間"].includes(label))
      lines.push(label + " " + value);
  }
  if (expansion.length)
    lines.splice(
      1,
      0,
      "引進 $" +
        purchase +
        (wall.length ? " · 擴欄 " : " · 擴池 ") +
        expansion.length +
        " 格 $" +
        (w.cash - next.cash - purchase),
      "淺綠框 " + expansion.map(location).join("、") + " · 黃框為落腳處",
    );
  if (wall.length)
    lines.splice(3, 0, "藍框為外移圍欄  " + wall.map(location).join("、"));
  if (family)
    lines.push(
      "含一隻子代需 " +
        family.demand +
        " 格 · " +
        (begin(structuredClone(next), first.id, added[1].id) || "可另行配對"),
    );
  if (warnings.size) lines.push("照護提醒\n" + [...warnings].join("\n"));
  return {
    next,
    places,
    added,
    lines,
    wall,
    expansion,
    gap: Math.max(0, report.reserved - report.space),
    cost: w.cash - next.cash,
  };
}
