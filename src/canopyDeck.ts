import {
  clearSight,
  edit,
  gate,
  links,
  publicWay,
  route,
  x,
  z,
  type World,
} from "./world.ts";
import { canopyAt } from "./climbingFrame.ts";

function component(w: World, origin: number, ok: (p: number) => boolean) {
  const seen = new Set([origin]);
  for (const cell of seen)
    for (const p of links(w, cell)) if (!seen.has(p) && ok(p)) seen.add(p);
  return seen;
}
function vantage(w: World, frame: number, p: number) {
  return (
    (x(frame) - x(p)) ** 2 + (z(frame) - z(p)) ** 2 <= 10 &&
    clearSight(w, p, frame)
  );
}
export function decks(w: World, frame: number) {
  return [...component(w, gate, (p) => publicWay(w.land[p].type))].filter(
    (p) => w.land[p].type === "觀景臺" && vantage(w, frame, p),
  );
}

type Offer = {
  error: string;
  next?: World;
  deck?: number;
  path?: number[];
  cost?: number;
};
// Preview the existing wall-to-deck transaction on a copy. Never pave
// through a neighbouring exhibit or remove a working gate to save distance.
export function planDeck(w: World, frame: number): Offer {
  if (!canopyAt(w, frame)) return { error: "攀爬架已移除" };
  if (decks(w, frame).length) return { error: "已有連通、看得到樹架的觀景臺" };
  const habitat = (p: number) =>
    ["草地", "池塘", "食臺"].includes(w.land[p].type);
  const inside = component(w, frame, habitat);
  const protectedCells = new Set(inside);
  for (const a of w.animals)
    if (!protectedCells.has(a.p))
      for (const p of component(w, a.p, habitat)) protectedCells.add(p);
  const paths = component(w, gate, (p) => publicWay(w.land[p].type));
  const offers: { deck: number; path: number[] }[] = [];
  for (const [p, c] of w.land.entries()) {
    if (
      c.type !== "圍欄" ||
      !vantage(w, frame, p) ||
      !links(w, p).some((d) => inside.has(d))
    )
      continue;
    const way = route(
      w,
      p,
      true,
      (d) => paths.has(d),
      (type, d) =>
        paths.has(d) ||
        (type === "草地" &&
          !protectedCells.has(d) &&
          !w.enrichment?.[d] &&
          !canopyAt(w, d)),
    );
    if (way) offers.push({ deck: p, path: way.slice(0, -1).reverse() });
  }
  let error = "找不到可直視樹架並從園外接通的圍欄，請手動規劃";
  for (const { deck, path } of offers.sort(
    (a, b) => a.path.length - b.path.length,
  )) {
    const next = structuredClone(w);
    let why = "";
    for (const d of path) if ((why = edit(next, d, "步道"))) break;
    why ||= edit(next, deck, "拆除") || edit(next, deck, "觀景臺");
    if (why) {
      error = why;
      continue;
    }
    if (decks(next, frame).includes(deck))
      return { error: "", next, deck, path, cost: w.cash - next.cash };
  }
  return { error };
}
