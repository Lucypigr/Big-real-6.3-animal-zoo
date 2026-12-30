import { edit, gate, hire, N, type Tool, type World } from "./world.ts";
import { buildBridge } from "./treetop.ts";
import { buildCanopy } from "./climbingFrame.ts";
import { primates, type Primate } from "./primates.ts";
import { openLedger } from "./finance.ts";

// The animal route is independent of the western public promenade.
// Templates use the ordinary transaction for every structure and animal.
export function grove(
  source: World,
  species: Primate,
): { error: string; world?: World; cost?: number } {
  if (!primates.includes(species)) return { error: "請選獼猴種類" };
  if (
    source.animals.length ||
    source.staff ||
    source.guests.length ||
    source.land.some((c, p) => p !== gate && (c.type !== "草地" || c.h)) ||
    Object.keys(source.canopy?.sites ?? {}).length ||
    source.enrichment
  )
    return { error: "請先另存現有園區，再從平坦的空地新園建造" };
  const w = structuredClone(source);
  const before = w.cash;
  openLedger(w);
  const work: [number, Tool][] = [];
  for (let j = 4; j <= 11; j++)
    for (let i = 3; i <= 11; i++) {
      if (j !== 4 && j !== 11 && i !== 3 && i !== 11) continue;
      const p = i + j * N;
      work.push([
        p,
        p === 64 ? "工作門" : [67, 108, 138].includes(p) ? "觀景臺" : "圍欄",
      ]);
    }
  for (const p of [
    22, 37, 52, 51, 50, 49, 48, 47, 62, 77, 92, 107, 122, 137, 53,
  ])
    work.push([p, "步道"]);
  work.push(
    [54, "茶屋"],
    [80, "食臺"],
    [83, "食臺"],
    [125, "食臺"],
    [139, "池塘"],
    [97, "池塘"],
    [98, "池塘"],
    [113, "池塘"],
    [128, "池塘"],
  );
  for (const p of [31, 61, 121, 151, 185, 102, 147, 84]) work.push([p, "林木"]);
  for (const [p, t] of work) {
    const why = edit(w, p, t);
    if (why) return { error: t + " · " + why };
  }
  for (const p of [81, 111, 156]) {
    const why = buildCanopy(w, p);
    if (why) return { error: "攀爬架 · " + why };
  }
  const why =
    buildBridge(w, 81, 111) ||
    buildBridge(w, 111, 156) ||
    edit(w, 82, species, false, "雌") ||
    edit(w, 110, species, false, "雄");
  if (why) return { error: why };
  hire(w, true);
  w.open = false;
  return { world: w, cost: before - w.cash, error: "" };
}
export function grovePanel(
  w: World,
  p: HTMLElement,
  btn: (text: string, cb: () => void) => HTMLButtonElement,
  accept: (world: World) => void,
  back: () => void,
) {
  p.textContent =
    "樹冠猴園 · 三座攀架連接兩段棧道，西岸步道可看猴群穿越。含一對成年獼猴、補給員、茶屋及三座觀景臺。開園後在建造 → 棲地與富化 → 樹棲攀爬架巡查耐久。";
  for (const species of primates) {
    const plan = grove(w, species);
    if (plan.world) {
      const next = plan.world;
      btn(species + " · $" + plan.cost + " · 餘 $" + next.cash, () =>
        accept(next),
      );
    } else {
      p.textContent += "\n" + species + " · " + plan.error;
    }
  }
  btn("返回建造", back);
}
