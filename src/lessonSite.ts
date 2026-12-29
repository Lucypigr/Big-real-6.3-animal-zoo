import { foxDens } from "./blueprint.ts";
import {
  edit,
  gate,
  route,
  visibleAnimals,
  toolCost,
  type Tool,
  type World,
} from "./world.ts";
import { condition } from "./family.ts";
export type Spot = { p: number; label: string; tool?: Tool };
const named = (p: number, label: string): Spot => ({ p, label });
export function site(w: World): Spot {
  const lesson = w.training!.page;
  const entry = named(gate, "入口廣場");
  const locate = (type: string) => w.land.findIndex((c) => c.type === type);
  const deck = locate("觀景臺"),
    tea = locate("茶屋"),
    tray = locate("食臺");
  const viewed = w.land.findIndex(
    (c, i) =>
      c.type === "觀景臺" &&
      visibleAnimals(w, i).length &&
      route(w, gate, false, (p) => p === i),
  );
  const viewing =
    viewed >= 0
      ? named(viewed, "可見動物的觀景臺")
      : deck >= 0
        ? named(deck, "檢查觀景臺視線")
        : entry;
  switch (lesson) {
    case 0:
      return named(gate, "入口 · 請調整遠近");
    case 1:
    case 2: {
      // Only guide an unoccupied starter site. Never replace the player's work.
      if (!w.animals.length) {
        const lots = foxDens[0].lots;
        const occupied = lots.find(
          (l) => w.land[l.p].type !== "草地" && w.land[l.p].type !== l.tool,
        );
        if (occupied) return named(occupied.p, "藍圖範圍已有設施");
        const missing = lots.filter((l) => w.land[l.p].type !== l.tool);
        // Complete both feeding approaches before importing the first adult.
        const next =
          missing.find((l) => l.tool !== "赤狐" && l.tool !== "北極狐") ??
          missing[0];
        if (next) {
          const { p, tool } = next;
          const issue = edit(structuredClone(w), p, tool);
          if (issue) return named(p, issue);
          return { p, tool, label: tool + " $" + toolCost(tool) };
        }
      }
      if (lesson === 2 && w.animals.length)
        return named(w.animals[0].p, "棲地 · 檢查圍欄");
      for (const p of [deck, tea])
        if (p >= 0 && !route(w, gate, false, (d) => p === d))
          return named(p, "步道未連通");
      return viewing;
    }
    case 3: {
      const low = w.land
        .flatMap((c, p) => (c.type === "食臺" && c.stock <= 10 ? [p] : []))
        .sort((a, b) => w.land[a].stock - w.land[b].stock)[0];
      if (low === undefined)
        return tray < 0
          ? named(gate, "請先設置食臺")
          : named(tray, "庫存充足 · 等待取食");
      const issue = edit(structuredClone(w), low, "補料");
      return issue
        ? named(low, issue)
        : { p: low, tool: "補料", label: "補料 $" + toolCost("補料") };
    }
    case 4:
      return named(gate, w.institute?.current?.phase ?? "研究站 · 入口");
    case 5:
      return viewing;
    case 6:
      return tea >= 0
        ? named(tea, "茶屋 · 庫存 " + w.land[tea].stock)
        : named(gate, "尚未建茶屋");
    case 7: {
      const pair =
        w.animals.find((a) => a.brood) ??
        w.animals.find((a) =>
          w.animals.some(
            (b) =>
              a.id !== b.id && a.species === b.species && !condition(w, a, b),
          ),
        );
      return pair
        ? named(
            pair.p,
            pair.species +
              " #" +
              pair.id +
              (pair.brood ? " · 繁育中" : " · 可配對"),
          )
        : named(gate, "請檢查配對條件");
    }
    case 8:
      return viewing;
    default: {
      const door = w.watch?.incident?.door ?? locate("工作門");
      return door >= 0
        ? named(door, "工作門 · 安全巡查")
        : named(gate, "尚未設工作門");
    }
  }
}
