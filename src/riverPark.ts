import { buildShelter } from "./shelter.ts";
import { startWatch } from "./safety.ts";
import { toggleDepot } from "./depot.ts";
import { boatPlan, dispatchBoat } from "./boat.ts";
import { enableHerd } from "./herd.ts";
import { edit, gate, hire, N, upkeep, type World, type Tool } from "./world.ts";
import { estimateRoad } from "./roads.ts";
import { setShift } from "./shifts.ts";
import { setSociety } from "./bonds.ts";
import { sign, switchStudy } from "./crowdNoise.ts";
import { openLedger } from "./finance.ts";
type Quote =
  | { world: World; cost: number; upkeep: number; error?: undefined }
  | { error: string; world?: undefined };
// A complete plan is applied on an isolated copy. Preserve all other parks,
// their clocks and this park's existing economy, options and scenario rules.
export function riverPark(source: World, managed: boolean): Quote {
  if (
    source.animals.length ||
    source.guests.length ||
    source.staff ||
    source.land.some((c, p) => p !== gate && (c.type !== "草地" || c.h !== 0))
  )
    return { error: "請從平坦的空地新園開始，現有園區會保留。" };
  let w = structuredClone(source);
  const before = w.spent;
  openLedger(w);
  for (const p of [20, 21, 22, 23, 24, 35, 36, 37, 38, 39]) {
    const error = edit(w, p, "池塘");
    if (error) return { error };
  }
  const bridge = estimateRoad(w, {
    tool: "棧橋",
    points: [gate, 52],
    mode: "沿線",
    width: 1,
  });
  if (!bridge.world)
    return { error: [...bridge.errors.values()][0] ?? "棧橋無法施工" };
  w = bridge.world;
  const lots: [number, Tool][] = [
    [51, "步道"],
    [50, "步道"],
    [49, "步道"],
    [48, "茶屋"],
    [53, "步道"],
    [54, "步道"],
    [55, "步道"],
  ];
  for (let j = 4; j <= 10; j++)
    for (let i = 3; i <= 11; i++) {
      if (j !== 4 && j !== 10 && i !== 3 && i !== 11) continue;
      const p = i + N * j;
      lots.push([
        p,
        p === 64 || p === 70 ? "工作門" : p === 67 ? "觀景臺" : "圍欄",
      ]);
    }
  lots.push(
    [79, "食臺"],
    [85, "食臺"],
    [111, "池塘"],
    [113, "池塘"],
    [19, "林木"],
    [40, "林木"],
    [33, "林木"],
    [132, "林木"],
    [82, "旋角羚"],
    [110, "旋角羚"],
  );
  for (const [p, t] of lots) {
    const error = edit(
      w,
      p,
      t,
      false,
      t === "旋角羚" ? (p === 82 ? "雌" : "雄") : undefined,
    );
    if (error) return { error: t + " · " + error };
  }
  if (managed) {
    hire(w, true);
    setSociety(w, true);
    if (!w.quiet) switchStudy(w);
    const error =
      sign(w, 67, true) || sign(w, 48, true) || setShift(w, "補給員", "全天");
    if (error) return { error };
  }
  return { world: w, cost: w.spent - before, upkeep: upkeep(w) };
}

export function herdPark(source: World): Quote {
  const plan = riverPark(source, true);
  if (!plan.world) return plan;
  const w = plan.world;
  const error = edit(w, 140, "食臺") || edit(w, 139, "旋角羚", false, "雌");
  if (error) return { error };
  enableHerd(w, true);
  return { world: w, cost: w.spent - source.spent, upkeep: upkeep(w) };
}

export function cruisePark(source: World): Quote {
  const base = riverPark(source, true);
  if (!base.world) return base;
  const error = edit(base.world, 34, "池塘");
  if (error) return { error };
  const built = boatPlan(base.world, 49, 34, 36);
  if (!built.world) return { error: built.error };
  const w = built.world;
  const start = dispatchBoat(w);
  if (start) return { error: start };
  return { world: w, cost: w.spent - source.spent, upkeep: upkeep(w) };
}

export function safeHarbour(source: World): Quote {
  const offer = cruisePark(source);
  if (!offer.world) return offer;
  const w = offer.world;
  const error =
    (!w.watch && startWatch(w)) ||
    buildShelter(w, 50) ||
    buildShelter(w, 54) ||
    (!w.depot?.active && toggleDepot(w));
  if (error) return { error };
  return { world: w, cost: w.spent - source.spent, upkeep: upkeep(w) };
}

export function riverPanel(
  w: World,
  p: HTMLElement,
  action: (title: string, run: () => void) => HTMLButtonElement,
  apply: (next: World) => void,
  back: () => void,
) {
  p.textContent =
    "雙岸羚谷 · 兩岸由棧橋連接，茶屋與觀景臺共用步道。草場含一對旋角羚、雙工作門、兩座食臺及兩處水源。";
  const section = p.parentElement!,
    plain = riverPark(w, false);
  if (!plain.world) {
    p.textContent += " " + plain.error;
    action("返回建造", back);
    return;
  }
  const plan = riverPark(w, true);
  const preview = document.createElement("canvas");
  preview.width = preview.height = N * 24;
  preview.setAttribute(
    "aria-label",
    "棧橋從北側入口跨溪，連接南岸茶屋、觀景臺和旋角羚棲地",
  );
  preview.role = "img";
  preview.style.cssText =
    "display:block;width:min(100%,24dvh);height:auto;aspect-ratio:1;touch-action:pan-y;margin:auto;border-radius:8px";
  const ctx = preview.getContext("2d")!;
  const palette: Partial<Record<Tool, string>> = {
    池塘: "#368891",
    草地: "#abbf80",
    棧橋: "#c18451",
    步道: "#e3cc99",
    工作門: "#4f3520",
    圍欄: "#755a45",
    觀景臺: "#b75c25",
    茶屋: "#ab4644",
    食臺: "#f6d859",
    林木: "#427154",
    入口: "#134b3b",
  };
  ctx.fillStyle = "#446452";
  ctx.fillRect(0, 0, preview.width, preview.height);
  for (const [i, c] of plain.world.land.entries()) {
    const x = (i % N) * 24,
      y = Math.floor(i / N) * 24;
    ctx.fillStyle = palette[c.type] ?? "#999";
    ctx.fillRect(x + 1, y + 1, 22, 22);
    if (plain.world.animals.some((a) => a.p === i)) {
      ctx.fillStyle = "#17372e";
      ctx.beginPath();
      ctx.arc(x + 12, y + 12, 8, 0, 2 * Math.PI);
      ctx.fill();
    }
  }
  section.append(preview);
  const info = document.createElement("p");
  info.textContent =
    "● 旋角羚　紅色茶屋　黃色食臺。每 10 秒維護 $" +
    plain.upkeep +
    "，另計送貨及人事。";
  section.append(info);
  function commit(managed: boolean) {
    const current = riverPark(w, managed);
    const quote = managed ? plan : plain;
    if (!current.world || !quote.world || current.cost !== quote.cost) {
      info.textContent = current.error ?? "報價已變，請返回重新預覽";
      return;
    }
    apply(current.world);
  }
  action("基本建園 $" + plain.cost, () => commit(false));
  const note = document.createElement("p");
  note.textContent =
    "含管理方案會聘補給員排全天班（每值勤 10 秒 $20），啟用同伴關係及噪音，在茶屋與觀景臺各設一處安靜區。完工後到營運開園。";
  section.append(note);
  if (plan.world)
    action("含管理方案 $" + plan.cost + " · 餘 $" + plan.world.cash, () =>
      commit(true),
    );
  else note.textContent += " " + plan.error;
  const herd = herdPark(w);
  const detail = document.createElement("p");
  detail.textContent =
    "群居方案含管理及南側第三座食臺，再引進第三隻旋角羚，啟用群體帶隊。先到營運開園，再從動物 → 動物清單 → 同伴關係追蹤。" +
    (herd.error ?? "");
  section.append(detail);
  if (herd.world)
    action("群居方案 $" + herd.cost + " · 餘 $" + herd.world.cash, () => {
      const current = herdPark(w);
      if (!current.world || current.cost !== herd.cost) {
        detail.textContent = current.error ?? "請返回重新預覽";
        return;
      }
      apply(current.world);
    });
  const cruise = cruisePark(w);
  const dock = document.createElement("p");
  dock.textContent =
    "遊船方案含管理，茶屋旁增設碼頭，開園後自動候客。每人 $8，每航次 $5，每 8 航次需檢修。" +
    (cruise.error ?? "");
  section.append(dock);
  if (cruise.world)
    action(
      "水岸遊船方案 $" + cruise.cost + " · 餘 $" + cruise.world.cash,
      () => {
        const current = cruisePark(w);
        if (!current.world || current.cost !== cruise.cost) {
          dock.textContent = current.error ?? "請返回重新預覽";
          return;
        }
        apply(current.world);
      },
    );
  const harbour = safeHarbour(w);
  const safety = document.createElement("p");
  safety.textContent =
    "安全港含遊船方案、保全、東西兩座避難處及入口倉。建議先累積 $650 再到安全中心演練，預留封園期間的人事及維護費。復園時需重新開放乘船。" +
    (harbour.error ?? "");
  section.append(safety);
  if (harbour.world)
    action(
      "雙岸安全港 $" + harbour.cost + " · 餘 $" + harbour.world.cash,
      () => {
        const live = safeHarbour(w);
        if (!live.world || live.cost !== harbour.cost) {
          safety.textContent = live.error ?? "請返回重新預覽";
          return;
        }
        apply(live.world);
      },
    );
  action("返回建造", back);
}
