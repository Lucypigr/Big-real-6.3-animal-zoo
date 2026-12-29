import type { World } from "./world.ts";
import { location } from "./plots.ts";
import { weatherHold } from "./hazards.ts";
import {
  buildCable,
  cableFares,
  cableTerms,
  serviceCost,
  runCost,
  dwellTimes,
  wearLimit,
  dismantleCable,
  scenicSpan,
  maintainCable,
  switchCable,
  live,
  survey,
  type CableLine,
  cabinSeats,
} from "./cable.ts";
import type { ridePanel } from "./ridePanel.ts";

export function cableStatus(w: World, l: CableLine) {
  return (
    (l.driver ? "手動發車 · " : "") + (weatherHold(w) ? "風暴 · " : "") +
    l.mode +
    " · 青艙 " +
    l.riders[l.side].length +
    " 人 · 紅艙 " +
    l.riders[1 - l.side].length +
    " 人"
  );
}
export function cablePanel(
  w: World,
  p: HTMLElement,
  action: Parameters<typeof ridePanel>[2],
  back: () => void,
  refresh: () => void,
  follow: (id: number) => void,
  pick: Parameters<typeof ridePanel>[6],
  note: (s: string) => void,
) {
  const t = w.cable,
    l = t?.line;
  const totals = () =>
    t
      ? "累計 " +
        t.completed +
        " 人次 · 纜車票 $" +
        t.income +
        " · 成本 $" +
        t.costs +
        "。"
      : "";
  function run(msg: string) {
    if (msg) return note(msg);
    refresh();
    note(
      w.cable?.line ? "纜車 · " + w.cable.line.mode : "已拆除纜車，保留步道",
    );
  }
  if (!l) {
    p.textContent =
      "雲谷纜車 · 在相距 9 公尺以上的步道間架設雙向索道，可跨越水域與棲地。兩站均須步行連回入口。" +
      totals();
    let proposal: HTMLButtonElement | undefined;
    const offer = (a: number, b: number) => {
      const q = survey(w, a, b);
      if (q.cost === undefined) return note(q.error);
      p.textContent =
        "雲谷纜車 · A " +
        location(a) +
        " ⇄ B " +
        location(b) +
        "，約 " +
        q.metres +
        " 公尺，兩座塔與兩台對開車廂。拆線不退款。";
      proposal?.remove();
      proposal = action("確認架設 $" + q.cost, () => run(buildCable(w, a, b)));
      p.after(proposal);
      note("確認後才收費");
    };
    action("自選塔位", () =>
      pick("點選 A 站步道", (a) => {
        if (w.land[a].type !== "步道") return note("塔位需選在步道上");
        pick("A " + location(a) + " · 點選 B 站步道", (b) => offer(a, b));
      }),
    );
    action("最遠雙站", () => {
      const best = scenicSpan(w);
      if (best) offer(...best);
      else note("請先建好連回入口的兩段步道");
    });
    action("返回營運", back);
    return;
  }
  const start = action("", () => run(switchCable(w)));
  action("跟拍青艙", () => follow(-5));
  action("跟拍紅艙", () => follow(-6));
  const settings = cableFares.map((f) =>
    action("纜車票 $" + f, () => run(cableTerms(w, f, l.dwell)), l.fare === f),
  );
  for (const d of dwellTimes)
    settings.push(
      action(
        "集客 " + d / 10 + " 秒",
        () => run(cableTerms(w, l.fare, d)),
        l.dwell === d,
      ),
    );
  const repair = action("檢修鋼索 $" + serviceCost, () =>
    run(maintainCable(w)),
  );
  settings.push(
    action("拆除纜線", () => {
      if (confirm("確定拆除車廂及兩座塔？保留原步道，不退款。"))
        run(dismantleCable(w));
    }),
  );
  action("返回營運", back);
  const sync = () => {
    const running = live(l);
    start.textContent =
      l.mode === "折返" ? "安全折返中" : running ? "停航" : "啟動纜車";
    start.disabled = l.mode === "折返";
    for (const b of settings) b.disabled = running;
    repair.disabled = running || !l.wear;
    p.textContent =
      cableStatus(w, l) +
      " · A " +
      location(l.stops[0]) +
      " 候車 " +
      l.queue[0].length +
      " 人，B " +
      location(l.stops[1]) +
      " 候車 " +
      l.queue[1].length +
      " 人。每艙 " +
      cabinSeats +
      " 席，每班 $" +
      runCost +
      "，索耗 " +
      l.wear +
      "/" +
      wearLimit +
      "。到站才收費，停航折返不收費。" +
      totals();
  };
  sync();
  return sync;
}
