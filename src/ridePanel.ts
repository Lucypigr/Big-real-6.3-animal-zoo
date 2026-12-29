import { weatherHold } from "./hazards.ts";
import type { World } from "./world.ts";
import { x, z } from "./world.ts";
import {
  capacity,
  corridor,
  dispatchFee,
  headways,
  layLine,
  longest,
  maintain,
  operate,
  removeLine,
  ridePrices,
  running,
  serviceFee,
  serviceLimit,
  setTerms,
} from "./transport.ts";

export function ridePanel(
  w: World,
  p: HTMLElement,
  action: (name: string, fn: () => void, on?: boolean) => HTMLButtonElement,
  back: () => void,
  refresh: () => void,
  follow: () => void,
  pick: (label: string, done: (cell: number) => void) => void,
  note: (s: string) => void,
) {
  const coord = (i: number) => "(" + (x(i) + 1) + "，" + (z(i) + 1) + ")";
  const line = w.transport?.line;
  function run(msg: string) {
    if (msg) return note(msg);
    note(
      w.transport?.line
        ? "接駁車 · " + w.transport.line.mode
        : "已拆除，保留原步道",
    );
    refresh();
  }
  const money = () =>
    w.transport
      ? "累計 " +
        w.transport.completed +
        " 人次 · 車資 $" +
        w.transport.income +
        " · 成本 $" +
        w.transport.costs
      : "";
  if (!line) {
    p.textContent =
      "遊園接駁 · 選擇至少四格的同高直線步道，兩端設站。順路旅客會比較步行、等車時間與車資。" +
      money();
    let proposal: HTMLButtonElement | undefined;
    const offer = (a: number, b: number) => {
      const r = corridor(w, a, b);
      if (!r.track) return note(r.error);
      p.textContent =
        "A " +
        coord(r.track[0]) +
        " ⇄ B " +
        coord(r.track.at(-1)!) +
        " · " +
        (r.track.length - 1) * 3 +
        " 公尺 · 含兩站一車，拆線無退款";
      note("確認前不會扣款");
      proposal?.remove();
      proposal = action("確認建線 $" + r.cost, () => run(layLine(w, a, b)));
      p.after(proposal);
    };
    action("建議最長路線", () => {
      const track = longest(w);
      if (!track.length) return note("請先鋪設四格以上的直線步道，連回入口");
      offer(track[0], track.at(-1)!);
    });
    action("點選兩站", () =>
      pick("點選起站步道", (a) => {
        if (w.land[a].type !== "步道") return note("請選擇步道");
        pick("起站 " + coord(a) + " · 點選另一端步道", (b) => offer(a, b));
      }),
    );
    action("返回營運", back);
    return;
  }
  const start = action("", () => run(operate(w)));
  action("跟拍接駁車", follow);
  const controls = ridePrices.map((f) =>
    action(
      "車資 $" + f,
      () => run(setTerms(w, f, line.dwell)),
      line.fare === f,
    ),
  );
  for (const d of headways)
    controls.push(
      action(
        "停站 " + d / 10 + " 秒",
        () => run(setTerms(w, line.fare, d)),
        line.dwell === d,
      ),
    );
  const service = action("保養 $" + serviceFee, () => run(maintain(w)));
  controls.push(
    action("拆除路線", () => {
      if (confirm("確定拆除兩站及車輛？不退費，保留原步道。"))
        run(removeLine(w));
    }),
  );
  action("返回營運", back);
  const sync = () => {
    const active = running(line);
    start.textContent = active ? "停駛" : "發車";
    for (const b of controls) b.disabled = active;
    service.disabled = active || !line.wear;
    p.textContent =
      (line.driver ? "手動發車 · " : "") + (weatherHold(w)?"風暴停駛":line.mode) +
      " · A " +
      coord(line.track[0]) +
      " 等候 " +
      line.queue[0].length +
      " 人 ⇄ B " +
      coord(line.track.at(-1)!) +
      " 等候 " +
      line.queue[1].length +
      " 人 · 乘車 " +
      line.onboard.length +
      "/" +
      capacity +
      " · 耗損 " +
      line.wear +
      "/" +
      serviceLimit +
      "。每班 $" +
      dispatchFee +
      "，到站才收車資。無客時待命，停駛改步行。" +
      money();
  };
  sync();
  return sync;
}
