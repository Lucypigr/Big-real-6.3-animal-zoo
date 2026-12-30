import {
  aides,
  chapters,
  regions,
  limits,
  deadline,
  tasks,
  type Mode,
  type Aid,
} from "./expedition.ts";
import { controls, options, toggle } from "./sandbox.ts";
import { newPark, campaignRegions, replay, terrainText } from "./regions.ts";
import type { World } from "./world.ts";
type Action = (
  label: string,
  fn: () => void,
  on?: boolean,
) => HTMLButtonElement;
type Draft = {
  mode: Mode;
  stage: number;
  seed: number;
  region: number;
  rules: Aid[];
};
export const itineraries = (): Draft => ({
  mode: "生涯",
  stage: 0,
  seed: crypto.getRandomValues(new Uint32Array(1))[0],
  region: 0,
  rules: [],
});
export function journeyPanel(
  w: World,
  p: HTMLElement,
  action: Action,
  draft: Draft | undefined,
  refresh: () => void,
  back: () => void,
  start: (park: World) => void,
) {
  const e = w.expedition,
    section = p.parentElement!;
  const line = (label: string) => {
    const node = document.createElement("p");
    node.textContent = label;
    section.append(node);
    return node;
  };
  p.id = "journey";
  if (draft) {
    const d = draft;
    p.textContent = "新園旅行簿　／　選擇玩法";
    for (const mode of ["生涯", "挑戰", "沙盒"] as Mode[])
      action(
        mode,
        () => {
          d.mode = mode;
          d.stage = 0;
          d.region = 0;
          refresh();
        },
        mode === d.mode,
      );
    if (d.mode === "挑戰") {
      line(
        "完成目標才會得分，時間依遊戲倍率前進。逾時能保留園區，或用原種子重試。",
      );
      chapters.forEach(([title], i) =>
        action(
          title,
          () => {
            d.stage = i;
            d.region = campaignRegions[i];
            refresh();
          },
          i === d.stage,
        ),
      );
    }
    if (d.mode !== "生涯") {
      line("生態地圖");
      regions.forEach((n, i) =>
        action(
          n,
          () => {
            d.region = i;
            refresh();
          },
          d.region === i,
        ),
      );
    }
    if (d.mode === "沙盒") {
      line(
        "創作資金為一次性 $1,000,000 開局。無限資金另借週轉金，補貼全部費用。成果試用套用六科效果，不計入正式研究。快速研究工時減半，節育阻止新配對，安全門閂防自然逃逸，預防疾病限新病例。自然陣雨每三分鐘一次。開園後在更多 → 旅程目標調整。",
      );
      for (const aid of aides)
        action(
          (d.rules.includes(aid) ? "✓ " : "") + aid,
          () => {
            d.rules = d.rules.includes(aid)
              ? d.rules.filter((a) => a !== aid)
              : [...d.rules, aid];
            refresh();
          },
          d.rules.includes(aid),
        ).setAttribute("aria-pressed", String(d.rules.includes(aid)));
    } else {
      const [title, story, hint] = chapters[d.stage];
      line(
        (d.mode === "生涯"
          ? "六站生涯 · 首站"
          : "限時 " + limits[d.stage] / 10 + " 秒") +
          "\n" +
          title +
          "\n" +
          story +
          "\n" +
          hint,
      );
    }
    const label = document.createElement("label");
    label.textContent = "地圖種子 ";
    const input = document.createElement("input");
    input.inputMode = "numeric";
    input.value = String(d.seed);
    input.maxLength = 10;
    input.setAttribute("aria-label", "地圖種子");
    label.append(input);
    section.append(label);
    action("隨機", () => {
      d.seed = itineraries().seed;
      refresh();
    });
    const preview = line("");
    const begin = action(
      "建立新園",
      () => {
        if (!begin.disabled) start(generate());
      },
      true,
    );
    action("取消", back);
    const generate = () =>
      newPark(
        d.mode,
        d.stage,
        d.region,
        d.seed,
        d.mode === "沙盒" ? d.rules : [],
      );
    function update() {
      begin.disabled =
        !/^\d{1,10}$/.test(input.value) || Number(input.value) > 0xffffffff;
      if (begin.disabled) {
        preview.textContent = "請輸入 0 至 4294967295 的整數";
        return;
      }
      d.seed = Number(input.value);
      const trial = generate();
      preview.textContent =
        terrainText(trial) +
        "\n資金 $" +
        trial.cash.toLocaleString() +
        " · 入口前保留平地";
    }
    input.oninput = update;
    update();
    return;
  }
  if (!e) return;
  const [title, story, hint] = e.custom ? ["自訂任務","在時限內同時達成所有目標。","同一組目標、地圖與種子可重試，保留最佳成績。"] : chapters[e.stage];
  const summary = () =>
    [
      e.mode + "　／　" + (e.mode === "沙盒" ? regions[e.region] : title),
      e.result
        ? e.result + " · " + e.score + " 分 · 最佳 " + e.best + " 分"
        : e.mode === "挑戰"
          ? "剩餘 " + Math.ceil((deadline(e) - w.time) / 10) + " 秒"
          : "種子 " + e.seed,
    ].join("\n");
  p.textContent = summary();
  const progress = line("");
  const update = () => {
    const text = summary();
    if (text !== p.textContent) p.textContent = text;
    const rows = tasks(w).map(
      ([task, now, goal]) =>
        (now >= goal ? "✓ " : "○ ") + task + "　" + now + " / " + goal,
    );
    const body =
      e.mode === "沙盒"
        ? "沙盒獨立營運，不累積生涯或挑戰分數。\n" +
          "現金 $" + w.cash.toLocaleString() + " · 補貼累計 $" + (e.backing?.paid ?? 0).toLocaleString() +
          (e.backing?.float ? "\n含週轉金 $" + e.backing.float.toLocaleString() + "，關閉後收回" : "") +
          (e.rules.includes("創作資金") ? "\n創作資金開局" : "")
        : rows.join("\n");
    if (progress.textContent !== body) progress.textContent = body;
  };
  update();
  if (e.mode === "沙盒") {
    const detail = line("即時設定 · 點選切換並查看影響。\n四季及團客請至營運調整。");
    detail.setAttribute("aria-live","polite");
    for (const aid of controls) {
      const b = action(aid, () => {
        const reason=toggle(w,aid);
        sync();
        detail.textContent = reason || aid + (e.rules.includes(aid) ? "已開啟 · " : "已關閉 · ") + options[aid];
        update();
      });
      function sync(){
        const on=e!.rules.includes(aid);
        b.textContent=(on?"✓ ":"")+aid;
        b.classList.toggle("on",on);
        b.setAttribute("aria-pressed", String(on));
      }
      sync();
    }
    line("更多 → 存檔 → 回到沙盒前，可取回進入沙盒前的園區。");
  }
  if (e.mode === "生涯" && e.result === "過關") {
    if (e.stage + 1 < chapters.length)
      action("前往下一站", () => start(replay(w, true)), true);
    else
      line(
        "六站生涯完成 · 總分 " +
          [...e.history, e.score!].reduce((a, b) => a + b, 0) +
          "\n林沅 · 六處棲地各有自己的節奏。謝謝你替牠們留了一席之地。",
      );
  }
  action("返回營運", back);
  action("重試本園", () => start(replay(w)));
  if (e.mode !== "沙盒")
    line(
      story +
        "\n" +
        hint +
        "\n結算每 1 秒檢查一次。過關 100 分，加上剩餘目標秒數與淨現金每百元 1 分（最多 100 分）。得分鎖定後仍可繼續經營。",
    );
  line(
    terrainText(w) +
      "\n地圖種子 " +
      e.seed +
      (e.mode === "生涯" ? " · 第 " + (e.stage + 1) + " / 6 站" : ""),
  );
  return () => {
    if (summary() !== p.textContent && e.result) {
      refresh();
      return;
    }
    update();
  };
}
