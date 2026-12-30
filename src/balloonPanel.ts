import {
  capacity,
  dispatch,
  fares,
  flight,
  groundPlan,
  height,
  hold,
  operating,
  reelCost,
  repair,
  repairCost,
  terms,
  wearLimit,
} from "./balloon.ts";
import { location } from "./plots.ts";
import { near, toolCost, type World } from "./world.ts";
import type { ridePanel } from "./ridePanel.ts";
export function balloonStatus(w: World) {
  const t = w.balloon,
    l = t?.line;
  if (!l) return "尚無繫留坪";
  return (
    "繫留氣球 · " +
    l.mode +
    " · " +
    height(l.elapsed).toFixed(1) +
    " m · " +
    l.riders.length +
    " 人 · 候乘 " +
    l.queue.length +
    " 人"
  );
}
export function balloonPanel(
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
  const l = w.balloon?.line;
  const totals = () =>
    w.balloon
      ? "\n累計 " +
        w.balloon.served +
        " 人 · 票收 $" +
        w.balloon.income +
        " · 取消 " +
        w.balloon.cancelled +
        " 人 · 含建造支出 $" +
        w.balloon.costs
      : "";
  const apply = (site: number, stop: number, remove = false) => {
    const q = groundPlan(w, site, stop, remove);
    if (!q.world) return note(q.error);
    install(q.world);
  };
  if (!l) {
    p.textContent =
      "路旁搭乘 · 選往觀景臺或商店會經過的步道旁同高空地，避開纜車。每班 " +
      capacity +
      " 人，降落時收費。" +
      totals();
    const options: HTMLButtonElement[] = [];
    function select(site: number) {
      for (const el of options) el.remove();
      options.length = 0;
      const stops = near(site, w).filter((n) => w.land[n].type === "步道");
      if (!stops.length || w.land[site]?.type !== "草地")
        return note("請點步道旁的空地");
      let error = "";
      for (const stop of stops) {
        const q = groundPlan(w, site, stop);
        if (!q.world) {
          error = q.error;
          continue;
        }
        options.push(
          action(
            "候乘點 " + location(stop) + " · 興建 $" + toolCost("繫留坪"),
            () => apply(site, stop),
            true,
          ),
        );
      }
      if (!options.length) return note(error);
      note("確認前不扣款");
      p.textContent =
        "繫留坪 " + location(site) + " · 選擇相鄰的步道作為候乘點。";
    }
    action("自選繫留坪", () => pick("點步道旁的同高空地", select));
    action("推薦坪位", () => {
      for (const [p, c] of w.land.entries())
        if (c.type === "步道")
          for (const site of near(p, w))
            if (w.land[site].type === "草地" && groundPlan(w, site, p).world)
              return select(site);
      note("找不到可用坪位，請確認天候、資金與步道旁的平地");
    });
    action("返回營運", back);
    return;
  }
  function run(reason: string) {
    if (reason) note(reason);
    else {
      refresh();
      note(balloonStatus(w));
    }
  }
  const start = action("", () => run(dispatch(w)));
  action("跟拍氣球", () => follow(-11));
  action("俯瞰園區", () => follow(-12));
  const prices = fares.map((f) =>
    action("氣球票 $" + f, () => run(terms(w, f)), l.fare === f),
  );
  const fix = action("檢修絞盤 $" + repairCost, () => run(repair(w)));
  const clear = action("拆除繫留坪 $" + toolCost("拆除"), () => {
    if (confirm("拆除繫留坪，保留候乘步道？")) apply(l.site, l.stop, true);
  });
  action("返回營運", back);
  const update = () => {
    const warning = hold(w, l.stop);
    const status =
      balloonStatus(w) +
      "\n坪位 " +
      location(l.site) +
      " · 步道 " +
      location(l.stop) +
      " · 每班 " +
      flight / 10 +
      " 秒 / $" +
      reelCost +
      " · 磨耗 " +
      l.wear +
      "/" +
      wearLimit +
      totals() +
      "\n" +
      (warning
        ? warning + " · 暫停起飛"
        : l.mode === "待修"
          ? "絞盤需檢修"
          : l.mode === "欠費"
            ? "補足起飛費後再啟航"
            : "往觀景臺或商店的遊客依預算與候乘人數選擇。正常降落才收票，停航即召回。");
    if (p.textContent !== status) p.textContent = status;
    const label = operating(l)
      ? l.mode === "回收"
        ? "回收中"
        : "停航召回"
      : "開放升空";
    if (start.textContent !== label) start.textContent = label;
    start.disabled = l.mode === "回收";
    for (const b of prices) b.disabled = operating(l);
    clear.disabled = operating(l);
    fix.disabled = !l.wear || operating(l);
  };
  update();
  return update;
}
