import {
  planLine,
  stationAt,
  stopsOf,
  stopFee,
  stopName,
  maxStops,
} from "./multistop.ts";
import { weatherHold } from "./hazards.ts";
import type { World } from "./world.ts";
import { x, z } from "./world.ts";
import {
  addBay, bayError, removeBay, adjustStop,
  layStops,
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
  const list = (cells: number[]) =>
    cells.map((n, i) => stopName(i, cells.length) + " " + coord(n)).join(" → ");
  const editRoute = (draft: number[]) => {
    const section = p.parentElement!;
    section.replaceChildren(p);
    section.scrollTop = 0;
    const r = planLine(w, draft);
    p.textContent =
      "自訂接駁 · 3～6 站，每站間隔至少 1 格。沿同高步道自動轉彎，不重走車道。\n" +
      (draft.length ? list(draft) : "選擇起站，依序加入沿途停靠點。") +
      (r.track
        ? "\n" + (r.track.length - 1) * 3 + " 公尺 · 現金 $" + w.cash
        : "");
    action(draft.length ? "加入下一站" : "選擇起站", () =>
      pick("點選第 " + (draft.length + 1) + " 站步道", (tile) => {
        const next = [...draft, tile];
        const result = planLine(w, next);
        if (!result.track) return note(result.error);
        note("已加入 " + coord(tile) + " · 確認前不扣款");
        editRoute(next);
      }),
    ).disabled = draft.length >= maxStops;
    if (draft.length) action("撤回末站", () => editRoute(draft.slice(0, -1)));
    if (r.track && draft.length >= 3)
      action("確認多站建線 $" + r.cost, () => run(layStops(w, draft)));
    action("取消規劃", refresh);
  };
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
    action("自訂多站路線", () => editRoute([]));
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
  controls.push(
    action("增減中途站", () => {
      pick(
        "點選車道內側步道 · 增設站臺 $" + stopFee + "，移除不退費",
        (tile) => {
          const removing = line.stops?.includes(tile);
          if (!line.track.slice(1, -1).includes(tile))
            return note("請選線內的步道，兩端不可移除");
          if (
            confirm(
              (removing
                ? "移除中途站，不退款 "
                : "增設中途站 $" + stopFee + " ") +
                coord(tile) +
                "？",
            )
          )
            run(adjustStop(w, tile));
        },
      );
    }),
  );
  let editingBays=false;
  controls.push(action("候車亭",()=>{
    editingBays=true;
    const section=p.parentElement!;
    section.replaceChildren(p);
    section.scrollTop=0;
    p.textContent="增建後，排隊旅客會走到站旁等車。每亭 $"+stopFee+"，拆除不退款。";
    stopsOf(line).forEach((n,i)=>{
      const name=stopName(i,line.queue.length)+"站";
      const q=w.land[n].rear;
      if(q!==undefined){
        action("拆亭 · "+name+" "+coord(q),()=>{
          if(confirm("拆除 "+name+" 候車亭？"))run(removeBay(w,n));
        });
      }else action("增建 · "+name+" "+coord(n),()=>{
        pick(name+" "+coord(n)+" · 點站旁同高空地",tile=>{
          const error=bayError(w,n,tile);
          if(error)return note(error);
          if(confirm(name+" 在 "+coord(tile)+" 增建一格候車亭，花費 $"+stopFee+"？"))run(addBay(w,n,tile));
        });
      });
    });
    action("返回接駁",refresh);
  }));
  const service = action("保養 $" + serviceFee, () => run(maintain(w)));
  controls.push(
    action("拆除路線", () => {
      if (confirm("確定拆除所有站臺及車輛？不退費，保留原步道。"))
        run(removeLine(w));
    }),
  );
  action("返回營運", back);
  const sync = () => {
    if(editingBays)return;
    const active = running(line);
    start.textContent = active ? "停駛" : "發車";
    for (const b of controls) b.disabled = active;
    service.disabled = active || !line.wear;
    p.textContent =
      (line.driver ? "手動發車 · " : "") +
      (weatherHold(w) ? "風暴停駛" : line.mode) +
      " " +
      stationAt(line) +
      " · 等候人數\n" +
      stopsOf(line)
        .map(
          (n, i) =>
            stopName(i, line.queue.length) +
            coord(n) + (w.land[n].rear===undefined?"":" 亭") +
            " " +
            line.queue[i].length,
        )
        .join(" ⇄ ") +
      "\n" +
      "續乘不加價" +
      " · 乘車 " +
      line.onboard.length +
      "/" +
      capacity +
      " · 耗損 " +
      line.wear +
      "/" +
      serviceLimit +
      "。每次發車 $" +
      dispatchFee +
      "，到站才收車資。無客時待命，停駛改步行。" +
      money();
  };
  sync();
  return sync;
}
