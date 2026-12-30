import { stamp } from "./strataView.ts";
import { sectionFor, reading, trialFee, trialTicks } from "./strata.ts";
import {
  sites,
  odds,
  eventFor,
  pending,
  respondDig,
  trialDig,
  successLimit,
  crossingFee,
  combinedLimit,
} from "./dig.ts";
import {
  explore,
  commissionCost,
  duration,
  supplies,
  nextTask,
} from "./institute.ts";
import type { World, Species } from "./world.ts";

type Action = (
  text: string,
  fn: () => void,
  active?: boolean,
) => HTMLButtonElement;
export function digPanel(
  w: World,
  n: Species,
  site: number,
  p: HTMLElement,
  action: Action,
  choose: (i: number) => void,
  exit: () => void,
  run: (fn: () => string, msg: string) => void,
  header: () => string,
) {
  const s = w.institute!,
    c = s.current,
    d = c?.dig;
  const section = p.parentElement!;
  const text = (label: string, tag = "p") => {
    const el = document.createElement(tag);
    el.textContent = label;
    section.append(el);
    return el;
  };
  text("霧溪群島  /  " + n + "調查隊", "h3");
  const frame = text("", "div");
  frame.className = "digChart";
  const paths = [
    "M148 126 Q90 147 63 85",
    "M148 126 Q187 96 220 49",
    "M148 126 Q184 157 231 152",
  ];
  const trees = Array.from({ length: 34 }, (_, i) => {
    const x = 17 + ((i * 19) % 140),
      y = 22 + ((i * 31) % 85);
    return (
      '<path transform="translate(' +
      x +
      " " +
      y +
      ')" d="M-3 0L0 -8L3 0Z" fill="#395f45" opacity=".6"/>'
    );
  }).join("");
  // All chart markup is local artwork. Labels and saved data use textContent.
  frame.innerHTML = `<svg viewBox="0 0 300 200" aria-hidden="true">
 <rect width="300" height="200" fill="#548989"/>
 <g stroke="#a6d4bd" stroke-width="1" fill="none" opacity=".65">
 <path d="M-5 180Q78 130 109 170T220 182T312 120 M-5 190Q78 140 108 181T222 191T312 131 M260 -2Q226 80 301 88"/>
 </g>
 <path fill="#d3bf89" stroke="#f4e4b2" stroke-width="5" d="M-5 170L33 157L64 131L97 141L113 163L140 161L148 141L173 147L195 120L211 125L212 151L242 160L266 146L253 133L269 109L232 101L220 76L247 69L270 26L245 -5H-5Z"/>
 <path fill="#91a56b" d="M-1 155L58 115L88 117L131 140L165 117L189 78L220 70L256 24L225 -1H0Z"/>
 <path fill="#d48952" d="M0 40L37 69L66 58L104 77L110 101L70 110L47 129L0 127Z"/>
 <g fill="none" stroke="#7d6538" opacity=".48">
 <path d="M0 144L50 113L91 109L108 126L139 138L179 100L157 72L186 47L173 0 M0 139L46 108L96 103L112 122L136 131L171 99L149 72L180 46L166 0 M0 119L51 90L82 91L98 84L68 63L36 82L0 51"/>
 </g>${trees}
 <path d="M133 0Q108 34 132 57T110 106T132 166" fill="none" stroke="#528f90" stroke-width="5"/>
 <g fill="#796747" stroke="#f3dba0" stroke-width="2"><path d="M144 58L169 16L187 58Z M195 67L225 17L248 66Z M168 71L197 19L225 71Z"/></g>
 <path fill="#fff1ca" d="M158 34L169 16L178 36L169 31L165 37Z M183 44L197 19L211 45L199 38L196 43L189 39Z"/>
 <g fill="none" stroke-linecap="round">${paths.map((r, i) => '<path d="' + r + '" stroke="' + (i === site ? "#742e18" : "#544e3e") + '" stroke-width="' + (i === site ? 4 : 2) + '" stroke-dasharray="4 6"/>').join("")}</g>
 <circle cx="148" cy="126" r="7" stroke="#fff8d9" stroke-width="3" fill="#913d24"/>
 <path fill="#fff4cd" d="M275 22L282 48L275 42L268 48Z"/>
 <g fill="#fff7d6" font-size="12" text-anchor="middle"><text x="275" y="17">N</text><text x="82" y="184">霧 溪 海 峽</text></g></svg>`;
  sites.forEach((r, i) => {
    const button = action(
      r.name,
      () => {
        if (!d) choose(i);
      },
      i === site,
    );
    button.setAttribute("aria-pressed", String(i === site));
    button.disabled = !!d;
    frame.append(button);
  });
  const here = sites[site],
    waiting = pending(w);
  const previous = d?.first && successLimit(n, s.seed, c!.attempt, d.first);
  const second = d?.second && successLimit(n, s.seed, c!.attempt, d.second);
  const score = (value: number) =>
    d?.next !== undefined ? value : combinedLimit(previous, value, second);
  if (d?.route) {
    const stage = d.second ? 2 : d.first ? 1 : 0;
    text(
      "三區調查 · 第 " +
        (stage + 1) +
        " / 3 站 · " +
        d.route.map((i) => sites[i].name).join(" → "),
    );
    if (d.first)
      text(
        sites[d.first.site].name +
          " · " +
          d.first.decision +
          " " +
          previous +
          " 分" +
          (d.second
            ? "　" +
              sites[d.second.site].name +
              " · " +
              d.second.decision +
              " " +
              second +
              " 分"
            : ""),
        "small",
      );
    text(
      stage === 2
        ? "下列百分比是三站合併成功率。"
        : "下列百分比只計本站評分，第三站結束才決定入藏。",
      "small",
    );
  } else if (d?.first)
    text(
      "第二站 · " +
        sites[d.first.site].name +
        " → " +
        here.name +
        "。首站" +
        d.first.decision +
        "取得 " +
        previous +
        " 分，以下顯示合併成功率。",
    );
  if (!d?.route && d?.next !== undefined)
    text(
      "第一站 · " +
        here.name +
        " → " +
        sites[d.next].name +
        "。本區百分比為首站評分，第二站結束才決定入藏。",
    );
  if (!d) {
    text(here.note);
    text(
      "遊戲設定 · " +
        here.domain +
        "線索較多。發掘約 " +
        duration(w, n, "發掘") / 10 +
        " 秒，耗材 1 份。途中需回覆事件，成功率 " +
        odds(n, site, false) +
        "–" +
        odds(n, site, true) +
        "%。另可依現場線索選層試掘。",
    );
    action(
      "派隊 $" + commissionCost(w, "發掘"),
      () => run(() => explore(w, n, site), "調查隊已出發"),
      true,
    );
    text(
      "雙區調查 · 加 $" +
        crossingFee +
        "，兩站各處理一次事件，工時約兩倍。兩站分數平均後無條件捨去小數，再加 7，最高 99%。共一次入藏機會。",
      "small",
    );
    sites.forEach((dest, i) => {
      if (i !== site)
        action(
          "續查" +
            dest.name +
            " · 共 $" +
            (commissionCost(w, "發掘") + crossingFee),
          () => run(() => explore(w, n, site, i), "雙區調查隊已出發"),
        );
    });
    text(
      "三區調查 · 從" +
        here.name +
        "出發，逐站回覆。工時約三倍，三站平均分捨去小數後加 11，最高 99%。只結算一次。",
      "small",
    );
    sites.forEach((dest, i) => {
      if (i === site) return;
      const last = sites.findIndex((_, j) => j !== site && j !== i);
      action(
        "經" +
          dest.name +
          "到" +
          sites[last].name +
          " · 共 $" +
          (commissionCost(w, "發掘") + 2 * crossingFee),
        () => run(() => explore(w, n, site, i, last), "三區調查隊已出發"),
      );
    });
  } else if (waiting) {
    const [story, gear, detour] = eventFor(s.seed, c!.attempt, site);
    text(story);
    action(
      gear + " · 耗材 1 · " + score(odds(n, site, true)) + "%",
      () => run(() => respondDig(w, "裝備"), "已送出裝備"),
      true,
    );
    action(detour + " · 加 4 秒 · " + score(odds(n, site, false)) + "%", () =>
      run(() => respondDig(w, "繞行"), "已採用備案"),
    );
    const survey = sectionFor(s.seed, c!.attempt, site);
    const base = odds(n, site, false);
    text("另案 · 岩層試掘", "h3");
    text(survey.clue);
    text(
      "選一層送驗，花費 $" +
        trialFee +
        "、加 " +
        trialTicks / 10 +
        " 秒，不加耗材。線索吻合 " +
        score(base + 12) +
        "%，未吻合 " +
        score(base - 5) +
        "%。",
      "small",
    );
    let row = -1;
    const buttons = survey.layers.map((name, i) => {
      const button = action(["上層", "中層", "下層"][i] + " · " + name, () => {
        row = i;
        buttons.forEach((b, j) =>
          b.setAttribute("aria-pressed", String(i === j)),
        );
        send.disabled = false;
        send.textContent = "試掘" + name + " $" + trialFee;
      });
      button.setAttribute("aria-pressed", "false");
      stamp(button, site, survey.order[i]);
      return button;
    });
    const send = action("選層後確認試掘", () =>
      run(() => trialDig(w, row), "已送出試掘指示"),
    );
    send.disabled = true;
  } else {
    if (d.decision === "試掘") text(reading(s.seed, c!.attempt, site, d.row!));
    text(
      d.decision
        ? (d.next !== undefined
            ? d.first
              ? "第二站評分 "
              : "第一站評分 "
            : "現場回報已收到 · 成功率 ") +
            successLimit(n, s.seed, c!.attempt, d) +
            "%"
        : "調查隊正在前往" + here.name + "，抵達後請決定如何應對。",
    );
  }
  action("返回物種頁", exit);
  if (s.materials <= 10)
    action("補充 5 份 $75", () => run(() => supplies(w), "已補貨"));
  for (const r of [...(s.digs ?? [])].reverse())
    text(
      "第 " +
        r.attempt +
        " 次 · " +
        r.species +
        "／" +
        (r.first ? sites[r.first.site].name + " → " : "") +
        (r.second ? sites[r.second.site].name + " → " : "") +
        sites[r.site].name +
        " · " +
        r.decision +
        " · " +
        (r.found ? "入藏" : "線索中斷"),
      "small",
    );
  return () => {
    if (!s.current?.dig && nextTask(w, n) !== "發掘") {
      exit();
      return;
    }
    if (d && c?.dig && d !== c.dig) {
      choose(c.dig.site);
      return;
    }
    if ((d && !c?.dig) || pending(w) !== waiting) {
      choose(site);
      return;
    }
    const label = header();
    if (p.textContent !== label) p.textContent = label;
  };
}
