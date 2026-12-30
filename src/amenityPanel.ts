import { startCircuit } from "./vendorRoute.ts";
import { atCounter, assignVendor, hireVendor, hireFee, assistedTicks } from "./vendor.ts";
import { shiftStatus, rates } from "./shifts.ts";
import {deliveryPrice} from "./depot.ts";
import { entrancePlan } from "./entrance.ts";
import {
  amenityPlan,
  configure,
  fees,
  problem,
  reservations,
  revert,
  services,
  type Use,
} from "./amenities.ts";
import { location } from "./plots.ts";
import {
  enableCleaning,
  recruitCleaner,
  dispatch,
  installBin,
  removeBin,
} from "./cleaning.ts";
import { supply, type World } from "./world.ts";
import type { ridePanel } from "./ridePanel.ts";
export function amenityPanel(
  w: World,
  p: HTMLElement,
  action: Parameters<typeof ridePanel>[2],
  back: () => void,
  edit: () => void,
  install: (world: World) => void,
  focus: (p: number) => void,
  pick: Parameters<typeof ridePanel>[6],
) {
  const box = p.parentElement!;
  let selected: number | undefined,
    msg = "",
    refresh = () => {};
  function show(note = "") {
    msg = note;
    box.replaceChildren(p);
    box.scrollTop = 0;
    const n = selected,
      s = n !== undefined ? w.amenities?.sites[n] : undefined;
    const run = (err: string) => {
      if (!err) edit();
      show(err);
    };
    if (s && n !== undefined) {
      const c = w.land[n], v=w.amenities?.vendor;
      refresh = () => {
        const booked = reservations(w, n),
          waste = w.cleaning?.sites[n];
        const text = [
          msg,
          s.kind!=="鮮果攤"?"":!v?"自助 2 秒，果攤員到場後 1.4 秒。每園一名正班，替班可至員工班表增聘。":
          (v.circuit?"自動巡攤 · ":"果攤員 · ")+(v.site===undefined?(v.circuit?"等候開攤":"召回"):location(v.site)+(atCounter(w,v.site)?" 在攤":" 未到崗"))+" · "+shiftStatus(w,"果攤員")+
          " · 協助 "+v.served+" 人 · $"+rates.果攤員+"/10 秒（員工班表可調班）",
          s.kind==="鮮果攤" && v ? "本攤協助 "+(s.assisted??0)+" 人（自 0.2.83 起）"+(v.circuit?"。先完成原攤預訂，再按趕得上的訂單數與步行時間派工。":""):"",
          s.kind +
            " " +
            location(n) +
            " · " +
            (problem(w, n) || "服務中") +
            " · 每人 " +
            (atCounter(w,n)?assistedTicks:services[s.kind].ticks) / 10 +
            " 秒",
          s.kind === "鮮果攤" ? "離園前飢餓達 48 才選購。取餐後飢餓歸零，耗一份庫存。" : "",
          "在途 " +
            (booked - c.queue.length) +
            " · 輪候 " +
            c.queue.length +
            " · 預訂上限 " +
            s.limit +
            " · 庫存 " +
            c.stock,
          "服務 " +
            s.served +
            " 人 · 收入 $" +
            s.income +
            " · 未完成 " +
            s.lost +
            " 人",
          w.cleaning
            ? "散落 " +
              (waste?.loose ?? 0) +
              " 件 · 桶內 " +
              (waste?.sorted ?? 0) +
              " 件 · 散落四件停用"
            : "啟用清潔計畫後，園內消費與公共服務會產生垃圾。",
          booked ? "有人預訂時不能調價或改容量，暫停可改道。" : "",
        ]
          .filter(Boolean)
          .join("\n");
        if (text !== p.textContent) p.textContent = text;
      };
      if(s.kind==="鮮果攤"){
        if(!v) action("聘果攤員 $"+hireFee,()=>run(hireVendor(w,n)));
        else {
          if(!v.circuit) action("自動巡攤",()=>run(startCircuit(w)));
          if(v.circuit || v.site!==n) action(v.circuit?"固定此攤":"派駐此攤",()=>run(assignVendor(w,n)));
          if(v.circuit || v.site===n) action("召回果攤員",()=>run(assignVendor(w)));
        }
      }
      action("查看現場", () => focus(n));
      action(s.open ? "暫停服務" : "恢復服務", () => {
        s.open = !s.open;
        run("");
      });
      for (const f of fees)
        action(
          "每次 $" + f,
          () => run(configure(w, n, f, s.limit)),
          s.fee === f,
        );
      for (const limit of [2, 4])
        action(
          "預訂 " + limit + " 人",
          () => run(configure(w, n, s.fee, limit)),
          s.limit === limit,
        );
      action("派員補給", () => run(supply(w, n)));
      const cleaning = w.cleaning;
      if (!cleaning) action("啟用清潔計畫", () => run(enableCleaning(w)));
      else {
        const bin = cleaning.sites[n]?.bin;
        action(bin ? "移除分類桶" : "設分類桶 $32", () =>
          run(bin ? removeBin(w, n) : installBin(w, n)),
        );
        if (!cleaning.staff)
          action("聘清潔員 $80", () => run(recruitCleaner(w)));
        else action("優先清掃", () => run(dispatch(w, n)));
      }
      if (!s.open)
        action("還原為驛站", () => {
          const err = revert(w, n);
          if (err) return show(err);
          selected = undefined;
          edit();
          show("已還原驛站，保留庫存");
        });
      action("返回餐飲與衛生站", () => {
        selected = undefined;
        show();
      });
    } else {
      refresh = () => {
        const text = [
          msg,
          "餐飲與衛生站 · 分組入園" + (w.parties ? "已開放" : "未開放"),
          "飢餓、口渴或如廁需求達 48 的分組遊客會找站。可在空地新建，或改裝一般驛站。訪客依距離、輪候與價格選擇，每次耗一份補給。",
          "已服務 " +
            (w.amenities?.served ?? 0) +
            " 人 · 收入 $" +
            (w.amenities?.income ?? 0),
        ]
          .filter(Boolean)
          .join("\n");
        if (p.textContent !== text) p.textContent = text;
      };
      if (!w.parties)
        action("開放分組入園", () => {
          w.parties = true;
          run("");
        });
      action("入口雙站方案", () => {
        show(
          "入口兩側新建公廁與飲水站，開放分組入園。基本版每次 $0／$2。巡迴版兩站各 $4，須聘補給員，已有推車不重複收費。每箱 10 份補給 $"+deliveryPrice(w)+"。",
        );
        for (const cart of [true, false]) {
          const q = entrancePlan(w, cart);
          const label = cart ? "巡迴雙站" : "基本雙站";
          const quote = action(
            q.world ? label + " $" + q.cost : label + " · " + q.error,
            () => {
              const live = entrancePlan(w, cart);
              if (!live.world || live.cost !== q.cost)
                return show(live.error ?? "報價已變，請重新選取");
              install(live.world);
            },
          );
          quote.disabled = !q.world;
          p.after(quote);
        }
      });
      for (const kind of Object.keys(services) as Use[]) {
        action("選址建" + kind, () =>
          pick("點連通步道旁空地或一般驛站", (site) => {
            const q = amenityPlan(w, site, kind);
            if (!q.world) return show(q.error);
            show(
              location(site) +
                " · " +
                kind +
                " · " +
                (w.land[site].type === "草地"
                  ? "含建築及初始庫存"
                  : "沿用現有庫存"),
            );
            const confirm = action(
              "確認" + kind + " $" + q.cost,
              () => {
                const live = amenityPlan(w, site, kind);
                if (!live.world) return show(live.error);
                install(live.world);
              },
              true,
            );
            p.after(confirm);
          }),
        );
      }
      for (const [id, s] of Object.entries(w.amenities?.sites ?? {}))
        action(s.kind + " " + location(+id), () => {
          selected = +id;
          show();
        });
      action("返回營運", back);
    }
    refresh();
  }
  show();
  return () => refresh();
}
