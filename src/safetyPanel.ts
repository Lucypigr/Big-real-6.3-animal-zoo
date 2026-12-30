import { fencePressure } from "./personnel.ts";
import {forecastDrillButton} from "./drillForecast.ts";
import {sheltered} from "./shelter.ts";
import { shiftStatus } from "./shifts.ts";
import { rescueTicks } from "./staffSkill.ts";
import { alarm, dispatch, riskRate, sensors, startWatch } from "./safety.ts";
import { x, z, type World } from "./world.ts";
type Action = (
  label: string,
  run: () => void,
  active?: boolean,
) => HTMLButtonElement;
const xy = (p: number) => x(p) + 1 + ", " + (z(p) + 1);
export function safetyPanel(
  w: World,
  p: HTMLElement,
  action: Action,
  back: () => void,
  focus: (id: number) => void,
  cases: () => void,
  shelters: () => void,
  sluice: () => void,
) {
  const section = p.parentElement!;
  let message = "",
    confirm = false,
    key = "";
  const rebuild = () => {
    key = "";
    refresh();
  };
  function run(fn: (w: World) => string) {
    message = fn(w);
    confirm = false;
    rebuild();
  }
  function refresh() {
    const s = w.watch,
      e = s?.incident,
      r = s?.report;
    const rows: string[] = [];
    if (w.shifts?.保全) rows.push("保全 · "+shiftStatus(w,"保全"));
    if (!s) {
      rows.push(
        "安全中心 · 保全尚未到職",
        "聘任後開始計算門閂損耗，每 10 秒薪資 $8。保全從入口沿步道輪巡工作門。",
        "巡檢圍欄滿 12 點也可能破裂。門閂損耗達 100 將觸發脫逃警報，暫停營業、疏散遊客，並派員引導動物回欄。",
      );
    } else if (e) {
      const a = w.animals.find((a) => a.id === e.id)!;
      rows.push(
        (e.drill ? "演練" : "緊急警報") +
          " · " +
          e.stage +
          "　" +
          a.species +
          " #" +
          a.id,
        (s.sluice?.door===e.door?"水閘 ":w.land[e.door].type==="圍欄"?"圍欄 ":"工作門 ") + xy(e.door) + " · " + a.action,
        "已離園 " +
          (e.visitors - w.guests.length) +
          " / " +
          e.visitors +
          " 人 · 支出 $" +
          e.cost,
        e.responding
          ? "保全 " +
              xy(s.officer.p) +
              " · " +
              (e.work
                ? "處理 " + Math.floor((e.work / rescueTicks(w)) * 100) + "%"
                : "已派遣")
          : "請立即派員 · " +
              Math.ceil((e.since + 300 - w.time) / 10) +
              " 秒後強制派遣",
        "加速或恢復時間以推進救援。遊客離園或入所後隔離動物，修復後全員返回入口才能重新開園。",
      );
    } else {
      const rate = riskRate(w);
      rows.push(
        "門閂損耗 " +
          s.risk +
          " / 100 · 每 10 秒 +" +
          (s.monitor ? Math.ceil(rate / 2) : rate),
        "保全 " + xy(s.officer.p) + " · 完成 " + s.rounds + " 趟 · 每 10 秒 $8",
        "每 20 秒可出勤，抵達一座門後損耗 −16。降雨、擁擠及動物不適會加速損耗。" +
          (s.monitor ? " 監測器已減緩損耗。" : ""),
      );
      if (fencePressure(w)) rows.push("圍欄受損加壓 +" + fencePressure(w) + "（監測減免前），請到員工管理 → 圍欄巡檢。");
      if (w.personnel?.fences) rows.push("滿 12 點且尚未出勤的圍欄可能破裂。保全疏散後救援 $45、修補 $65。");
      if (s.risk === 100)
        rows.push("損耗達上限，陸生、兩棲或飛行成體可到達故障門時將通報。");
      if (r)
        rows.push(
          "已結案 · " + (r.responder ? r.responder + "保全 · " : "") +
            r.cause +
            " #" +
            r.id +
            " · " +
            r.elapsed / 10 +
            " 秒 · $" +
            r.cost +
            " · 撤離 " +
            r.count +
            " 人",
          "累計事故 " +
            s.accidents +
            " 次，演練 " +
            s.drills +
            " 次。" +
            (!w.open ? "請回營運開園，接駁車另行復駛。" : ""),
        );
      if (confirm)
        rows.push(
          "封園並疏散所有遊客。演練會中斷評價行程，救援 $45、修門 $65，資金不足仍扣款。陸生或兩棲成體需可從工作門走上步道。飛行成體需已落地，門內空草地、門與門外步道等高。水生動物需接通水閘與獨立緩衝池。",
        );
    }
    if(w.shelters)rows.push((e&&e.stage!=="返回"?"已入所 "+w.guests.filter(g=>sheltered(w,g)).length:"安全離所 "+w.shelters.sheltered)+" 人 · 改道 "+w.shelters.diverted+" 人次");
    if (message) rows.push(message);
    const text = rows.join("\n");
    if (text !== p.textContent) p.textContent = text;
    const mode = [!!s, !!e, e?.responding, confirm].join();
    if (mode === key) return;
    key = mode;
    section.replaceChildren(p);
    section.scrollTop = 0;
    if (!s) action("聘請保全 $90", () => run(startWatch));
    else if (e) {
      if (!e.responding) action("派遣救援", () => run(dispatch), true);
      action("追蹤動物", () => focus(e.id));
      action("追蹤保全", () => focus(-2));
    } else if (confirm) {
      forecastDrillButton(w,action("試算疏散風險",()=>{}),text=>{message=text;refresh()});
      action("確認演練", () => run(alarm), true);
      action("取消", () => {
        confirm = false;
        rebuild();
      });
    } else {
      action(s.patrol ? "暫停巡查" : "恢復巡查", () => {
        s.patrol = !s.patrol;
        message = s.patrol ? "" : "目前巡查結束後待命，值班期間照付。";
        rebuild();
      });
      action(s.auto ? "改為手動派遣" : "改為自動派遣", () => {
        s.auto = !s.auto;
        message = s.auto
          ? "警報時自動派員"
          : "警報後 30 秒無人應答將強制派員。";
        rebuild();
      });
      if (!s.monitor) action("加裝監測器 $150", () => run(sensors));
      action("追蹤保全", () => focus(-2));
      action("封園演練", () => {
        message = "";
        confirm = true;
        rebuild();
      });
    }
    if(s&&!confirm&&!e)action("水閘救援站",sluice);
    if(s&&!confirm)action("分區避難",shelters);
    action("事故調查", cases);
    action("返回營運", back);
  }
  refresh();
  return refresh;
}
