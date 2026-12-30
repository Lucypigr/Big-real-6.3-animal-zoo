import {fitHatch,hatchPrice,hatchStatus} from "./hatch.ts";
import {
  pharmacyPlan, pharmacyCost, reservePack,
  blocked,
  fitBench,
  clinicPlan,
  recallPack,
  removeClinic,
  requestPack,
  serviceClinic,
} from "./clinic.ts";
import { deliveryPrice } from "./depot.ts";
import { near, gate, x, z, supply, type World } from "./world.ts";
const coords = (p: number) => x(p) + 1 + "・" + (z(p) + 1);
type Button = (
  label: string,
  run: () => void,
  active?: boolean,
) => HTMLButtonElement;
export function clinicPanel(
  w: World,
  p: HTMLElement,
  action: Button,
  back: () => void,
  install: (next: World) => void,
  focus: (p: number) => void,
  pick: (label: string, fn: (p: number) => void) => void,
  clear: () => void,
) {
  const panel = p.parentElement!;
  let choosing = false;
  let key = "",
    msg = "",
    quote: { p: number; cost: number } | undefined;
  function run(reason: string) {
    msg = reason;
    if (!reason) clear();
    key = "";
    refresh();
  }
  function select(site: number) {
    const q = clinicPlan(w, site);
    if (!q.world) {
      quote = undefined;
      run(q.error);
      return;
    }
    quote = { p: site, cost: q.cost };
    run("");
  }
  function refresh() {
    const v = w.vet!,
      c = v.clinic;
    const rows: string[] = [];
    if (!c) {
      rows.push(
        "園區診療站 · 每園一座",
        "選連通步道旁空地，或改裝一般驛站 $170。改裝後不再接待休息旅客。",
        "獸醫到站領 3 份藥，需時 3 秒並支付 $30、耗 3 份補給。每三批需保養 $25，仍可回入口補藥。",
      );
      if (quote)
        rows.push(
          coords(quote.p) +
            " · " +
            (w.land[quote.p].type === "草地"
              ? "含建築與 10 份初始庫存"
              : "保留驛站庫存") +
            " · 合計 $" +
            quote.cost,
        );
    } else {
      const site = c.site;
      rows.push(
        "診療站 " + coords(site) + " · " + (blocked(w) || "可領藥"),
        "站內補給 " +
          w.land[site].stock +
          " · 藥箱 " +
          v.stock +
          "/6 · 已領 " +
          c.loads +
          " 批",
        "保養前可領 " +
          (3 - c.loads + c.repairs * 3) +
          " 批 · " +
          (c.auto ? "自動" : "手動"),
        "獸醫 " +
          coords(v.staff.p) +
          " · " +
          (c.trip?.work
            ? (c.trip.tune ? "整備 " : "領藥 ") + c.trip.work + "/30"
            : v.status),
        "從入口到站，領藥後可直接出診。每批 $30 加 3 份補給。自動模式餘藥 ≤1 時安排。",
      );
      if (c.pharmacy) rows.push("備藥庫 " + coords(c.pharmacy.site) + " · 預留 " + c.pharmacy.reserve + "/9 份。站內不足三份時，獸醫領藥完成才拆一批。");
      else if (choosing) rows.push("請選同高空地一格，庫門朝診療站。可預留三批補給，建成時為空庫。");
      if(c.hatch)rows.push("培育室 · 已完成 "+c.hatch.uses+" 次 · "+(hatchStatus(w)||"請從圖鑑與研究選擇史前物種"));
      else rows.push("加裝培育室需入口研究站，水 +1、電 +2。");
      if (c.bench)
        rows.push(
          "器材磨損 " +
            v.wear +
            "/4 · 已整備 " +
            c.bench.uses +
            " 次 · " +
            (blocked(w, true) || "可整備"),
          "到站 3 秒耗補給 1 份和 $15。自動整備在磨損滿時出發。",
        );
      else rows.push("加裝整備台用電 +1，可讓獸醫回站保養器材。");
      if (c.trip) rows.push("取消或停機不扣款。取消會關閉對應自動模式。");
    }
    if (msg) rows.push(msg);
    const text = rows.join("\n");
    if (p.textContent !== text) p.textContent = text;
    const mode = [!!c, c?.auto, !!c?.trip, c?.bench?.auto, quote?.p].join();
    if (key === mode) return;
    key = mode;
    panel.replaceChildren(p);
    panel.scrollTop = 0;
    if (!c) {
      if (quote) {
        const shown = quote;
        action(
          "確認施工 $" + shown.cost,
          () => {
            const q = clinicPlan(w, shown.p);
            if (!q.world || q.cost !== shown.cost) {
              quote = undefined;
              run("error" in q && q.error ? q.error : "報價已變，請重新選址");
              return;
            }
            install(q.world);
          },
          true,
        );
        action("取消選址", () => {
          quote = undefined;
          run("");
        });
      } else {
        action("地圖選址", () => pick("請點步道旁空地或空閒驛站", select));
        for (const site of [gate + 14, gate + 16])
          if (w.land[site].type === "草地")
            action("入口側 " + coords(site), () => select(site));
        for (const [site, tile] of w.land.entries())
          if (
            tile.type === "驛站" &&
            !tile.house &&
            !w.inns?.sites[site] &&
            !w.amenities?.sites[site]
          )
            action("改裝 " + coords(site), () => select(site));
      }
    } else {
      const site = c.site;
      if (!c.trip) {
        if (c.pharmacy) {
          action("預留三份", () => run(reservePack(w)));
          action("取回三份", () => run(reservePack(w, true)));
          action("拆除備藥庫", () => {
            if (!confirm("拆庫不退費，確定拆除？")) return;
            const q = pharmacyPlan(w);
            if (q.world) install(q.world);
            else run(q.error);
          });
        } else if (choosing) {
          for (const n of near(site,w)) action("庫址 " + coords(n), () => {
            const q = pharmacyPlan(w,n);
            if (!q.world) return run(q.error);
            if (confirm("在 " + coords(n) + " 增建備藥庫 $" + pharmacyCost + "？")) install(q.world);
          });
          action("取消增建", () => { choosing=false; run(""); });
        } else action("增建備藥庫 $" + pharmacyCost, () => { choosing=true; run(""); });
      }
      if (c.trip)
        action(c.trip.tune ? "取消整備" : "取消領藥", () => {
          recallPack(w);
          run("");
        });
      else {
        if (c.bench) {
          action("派獸醫整備 $15", () => run(requestPack(w, true)));
          action(c.bench.auto ? "關閉自動整備" : "開啟自動整備", () => {
            const bench = w.vet!.clinic!.bench!;
            bench.auto = !bench.auto;
            run("");
          });
        } else
          action("加裝整備台 $130", () => {
            const next = structuredClone(w);
            const error = fitBench(next);
            if (error) run(error);
            else install(next);
          });
        action("派獸醫領藥 $30", () => run(requestPack(w)), true);
        action(c.auto ? "關閉自動補藥" : "開啟自動補藥", () => {
          w.vet!.clinic!.auto = !w.vet!.clinic!.auto;
          run("");
        });
      }
      if(!c.hatch&&!c.trip)action("加裝培育室 $"+hatchPrice,()=>{
        const next=structuredClone(w);
        const issue=fitHatch(next);
        if(issue)run(issue);else install(next);
      });
      action("查看診療站", () => focus(site));
      action("派員補給 $" + deliveryPrice(w), () => run(supply(w, site)));
      action("設備保養 $25", () => run(serviceClinic(w)));
      if (!c.auto && !c.trip && !c.bench?.auto)
        action("還原為驛站", () => {
          if (!confirm("拆除診療設備不退費，庫存保留。確定還原？")) return;
          const next = structuredClone(w);
          const error = removeClinic(next);
          if (error) run(error);
          else install(next);
        });
    }
    action("返回獸醫", back);
  }
  refresh();
  return refresh;
}
