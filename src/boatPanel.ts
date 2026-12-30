import {
  active,
  sailingWait,
  dwellOptions,
  boatFare,
  boatPlan,
  pavilionPlan,
  pavilionCost,
  buildCost,
  capacity,
  dispatchBoat,
  duration,
  fares,
  progress,
  repairBoat,
  repairCost,
  tripCost,
  wearLimit,
} from "./boat.ts";
import { hold } from "./balloon.ts";
import { location } from "./plots.ts";
import { near, type World } from "./world.ts";
import type { ridePanel } from "./ridePanel.ts";
export function boatStatus(w: World) {
  const l = w.boat?.line;
  if (!l) return "尚無碼頭";
  const mode =
    l.mode === "航行" && l.elapsed > duration(l) / 2
      ? "返航"
      : l.mode === "風停"
        ? hold(w, l.stop) || "停航待命"
        : l.mode;
  return (
    "觀光船 · " +
    mode +
    " · 離岸 " +
    (3 * progress(l, l.elapsed)).toFixed(1) +
    " m · 船上 " +
    l.riders.length +
    " · 候船 " +
    l.queue.length
  );
}
export function boatPanel(
  w: World,
  p: HTMLElement,
  action: Parameters<typeof ridePanel>[2],
  back: () => void,
  refresh: () => void,
  follow: (id: number) => void,
  pick: Parameters<typeof ridePanel>[6],
  note: (s: string) => void,
  install: (next: World) => void,
) {
  const l = w.boat?.line;
  const totals = () =>
    w.boat
      ? "\n載客 " +
        w.boat.served +
        " 人 · 船票 $" +
        w.boat.income +
        " · 取消 " +
        w.boat.cancelled +
        " 人 · 含建造支出 $" +
        w.boat.costs
      : "";
  function apply(stop: number, site: number, end: number, remove = false) {
    const q = boatPlan(w, stop, site, end, remove);
    if (q.world) install(q.world);
    else note(q.error);
  }
  if (!l) {
    p.textContent =
      "在遊客往觀景臺或商店經過的步道旁，選擇同高的池塘作為碼頭，再指定折返點。水路共 3 至 12 格，不穿越棧橋。每班 " +
      capacity +
      " 人，正常靠岸才收票。" +
      totals();
    let options: HTMLButtonElement[] = [];
    function reset() {
      for (const b of options) b.remove();
      options = [];
    }
    function select(site: number, end: number) {
      reset();
      const stops = near(site, w).filter((n) => w.land[n].type === "步道");
      let msg = "需緊鄰步道";
      for (const stop of stops) {
        const q = boatPlan(w, stop, site, end);
        if (!q.world) {
          msg = q.error;
          continue;
        }
        const l = q.world.boat!.line!;
        p.textContent =
          "水路 " +
          l.path.map(location).join(" → ") +
          " 原路返港\n每班 " +
          duration(l) / 10 +
          " 秒 · 航費 $" +
          tripCost +
          "。請確認候船步道。";
        options.push(
          action(
            "候船 " + location(stop) + " · 興建 $" + buildCost,
            () => apply(stop, site, end),
            true,
          ),
        );
      }
      note(options.length ? "確認前不扣款" : msg);
    }
    action("自選碼頭", () => {
      reset();
      pick("點選步道旁的池塘", (site) => {
        if (
          w.land[site].type !== "池塘" ||
          !near(site, w).some((n) => w.land[n].type === "步道")
        )
          return note("請選緊鄰步道的池塘");
        pick("碼頭 " + location(site) + " · 點選水路折返點", (end) =>
          select(site, end),
        );
      });
    });
    action("推薦水路", () => {
      const water = w.land.flatMap((c, p) => (c.type === "池塘" ? [p] : []));
      for (const site of water)
        for (const stop of near(site, w)) {
          if (w.land[stop].type !== "步道") continue;
          for (const end of water)
            if (boatPlan(w, stop, site, end).world) return select(site, end);
        }
      note("請確認步道旁有連通水域、天候正常且資金足夠");
    });
    action("返回營運", back);
    return;
  }
  function run(reason: string) {
    if (reason) note(reason);
    else {
      refresh();
      note(boatStatus(w));
    }
  }
  const start = action("", () => run(dispatchBoat(w)));
  action("跟拍觀光船", () => follow(-13));
  action("船頭觀景", () => follow(-14));
  const pavilion = action(
    l.pavilion === undefined ? "增建候船廊 $" + pavilionCost : "拆除候船廊",
    () => {
      const applyLot = (q?: number) => {
        const result = pavilionPlan(w, q);
        if (!result.world) return note(result.error);
        if (
          confirm(
            q === undefined
              ? "拆除候船廊，恢復路邊候船？不退款。"
              : location(q) + " · 增建兩排候船廊，花費 $" + pavilionCost + "？",
          )
        )
          install(result.world);
      };
      if (l.pavilion !== undefined) return applyLot();
      pick("點選 " + location(l.stop) + " 步道旁一格同高空地", (q) =>
        applyLot(q),
      );
    },
  );
  const prices = fares.map((f) =>
    action("船票 $" + f, () => run(boatFare(w, f)), l.fare === f),
  );
  for (const d of dwellOptions)
    prices.push(
      action(
        "候客 " + d / 10 + " 秒",
        () => run(sailingWait(w, d)),
        (l.dwell ?? 20) === d,
      ),
    );
  const fix = action("檢修船機 $" + repairCost, () => run(repairBoat(w)));
  const clear = action("拆除碼頭 $10", () => {
    if (
      confirm(
        l.pavilion === undefined
          ? "拆除碼頭，保留池塘與步道？"
          : "一併拆除碼頭與候船廊，保留池塘與步道？",
      )
    )
      apply(l.stop, l.site, l.path.at(-1)!, true);
  });
  action("返回營運", back);
  const update = () => {
    const warning = hold(w, l.stop);
    const text =
      boatStatus(w) +
      "\n步道 " +
      location(l.stop) +
      (l.pavilion === undefined ? "" : " · 候船廊 " + location(l.pavilion)) +
      " · 航道 " +
      l.path.map(location).join(" → ") +
      "\n每班 " +
      duration(l) / 10 +
      " 秒 / $" +
      tripCost +
      " · 磨耗 " +
      l.wear +
      "/" +
      wearLimit +
      totals() +
      "\n" +
      (warning
        ? warning + " · 暫停開船"
        : l.mode === "待修"
          ? "請檢修船機"
          : l.mode === "欠費"
            ? "補足航費後再開船"
            : "首位候客開始計時，滿 4 人提前發船。召回免收票。");
    if (p.textContent !== text) p.textContent = text;
    const label = active(l)
      ? l.mode === "召回"
        ? "召回中"
        : "停航召回"
      : "開放乘船";
    if (start.textContent !== label) start.textContent = label;
    start.disabled = l.mode === "召回";
    for (const b of prices) b.disabled = active(l);
    pavilion.disabled = clear.disabled = active(l);
    fix.disabled = !l.wear || active(l);
  };
  update();
  return update;
}
