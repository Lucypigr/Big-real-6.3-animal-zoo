import { type World, sightings } from "./world.ts";
import { establish } from "./institute.ts";
import { plate } from "./fieldGuide.ts";
import { coord } from "./survey.ts";
import {
  courseMiss,
  themes,
  findCourse,
  schedule,
  planError,
  pauseCourse,
  printBooks,
  contrast,
} from "./course.ts";

export function coursePanel(
  w: World,
  p: HTMLElement,
  action: (label: string, fn: () => void) => HTMLButtonElement,
  back: () => void,
  locate: (i: number) => void,
  changed: () => void,
) {
  const panel = p.parentElement!;
  const decks = w.land.flatMap((c, i) => (c.type === "觀景臺" ? [i] : []));
  const s = w.institute;
  p.id = "course";
  if (!s) {
    p.textContent =
      "兩站觀察課 · 研究站編製野外手冊。遊客需從兩座不同的觀景臺親眼看到符合主題的動物，才會結業。";
    action("設置研究站 $260", () => {
      const err = establish(w);
      if (err) p.textContent = err;
      else changed();
    });
    action("返回營運", back);
    return () => {};
  }
  const c = s.course;
  const select = (
    title: string,
    options: [string, string][],
    value: string,
  ) => {
    const label = document.createElement("label"),
      el = document.createElement("select");
    label.className = "courseOption";
    label.textContent = title;
    el.setAttribute("aria-label", title);
    for (const [key, text] of options) el.add(new Option(text, key));
    if (c?.active && !options.some(([k]) => k === value)) {
      el.add(new Option("原站已拆除", value));
      el.value = value;
    }
    if (options.some(([k]) => k === value)) el.value = value;
    el.disabled = !!c?.active;
    label.append(el);
    panel.append(label);
    return el;
  };
  const choices = decks.map((d, i): [string, string] => [
    String(d),
    "臺 " + (i + 1) + " · " + coord(d),
  ]);
  const from = select("起點", choices, String(c?.from ?? decks[0]));
  const to = select("終點", choices, String(c?.to ?? decks[1]));
  const topic = select(
    "主題",
    themes.map((t) => [t, t]),
    c?.theme ?? themes[0],
  );
  const info = document.createElement("p");
  info.id = "courseStatus";
  panel.append(info);
  let message = "";
  let proposedAt: number | undefined;
  const error = (err: string) => {
    message = err;
    refresh(true);
  };
  if (c?.active) {
    action(c.hold ? "恢復發冊" : "暫緩發冊", () => {
      if (c.hold) delete c.hold;
      else c.hold = true;
      changed();
    });
    action("停止發冊", () => {
      if (
        c.roster.length &&
        !confirm(
          "仍有 " +
            c.roster.length +
            " 人在途中，停課將中止其學習，已發手冊不回收。",
        )
      )
        return;
      pauseCourse(w);
      changed();
    });
  } else {
    action("尋找符合主題的兩站", () => {
      proposedAt = w.time;
      const proposal = findCourse(w, themes[topic.selectedIndex]);
      if (!proposal)
        return error("目前沒有相符且連通的兩站，請等動物靠近或改選主題");
      from.value = String(proposal.from);
      to.value = String(proposal.to);
      error(
        "已選取當下最短路線 · 從入口共 " +
          proposal.steps +
          " 格。按開始觀察課排定",
      );
    }).disabled = decks.length < 2;
    action("開始觀察課", () => {
      const err = schedule(
        w,
        Number(from.value),
        Number(to.value),
        themes[topic.selectedIndex],
      );
      if (err) error(err);
      else changed();
    }).disabled = decks.length < 2;
  }
  if (c)
    action("印製 8 本 $40", () => {
      const err = printBooks(w);
      if (err) error(err);
      else changed();
    });
  action("返回營運", back);
  for (const [name, el] of [
    ["查看起點", from],
    ["查看終點", to],
  ] as const)
    action(name, () => locate(Number(el.value))).disabled =
      !decks.length ||
      (!!c?.active && !decks.includes(name === "查看起點" ? c.from : c.to));
  const report = document.createElement("p");
  report.id = "courseMiss";
  panel.append(report);
  const help = document.createElement("p");
  help.className = "key";
  help.textContent =
    "物種比較需不同物種，水陸空需不同活動域，古今對照需現代和史前各一種。相似體型辨識需觀察同一體型組的兩個物種，例如赤狐和北極狐。暫緩發冊保留在途名額，停止發冊會立即停課。第一站目擊後走向指定第二站才領冊。途中停課、第二站落空或不符主題會耗用手冊。結業算入離園學習評價，每四人獲 1 保育點。";
  panel.append(help);
  const story = document.createElement("p");
  story.hidden = true;
  panel.append(story);
  let prior: string[] | undefined;
  let last = -1;
  function refresh(force = false) {
    if (!force && last === w.time) return;
    last = w.time;
    if (proposedAt !== undefined && proposedAt !== last) {
      message = "";
      proposedAt = undefined;
    }
    const current = w.institute!.course;
    if (current?.last && prior !== current.last) {
      prior = current.last;
      story.hidden = false;
      story.textContent =
        "最近一次結業紀錄\n" +
        current.last
          .map((n) => n + " · " + plate(n).era + "\n" + plate(n).description)
          .join("\n");
    }
    const a = c?.active ? c.from : Number(from.value),
      b = c?.active ? c.to : Number(to.value);
    const status = decks.length < 2 ? "請先接通兩座觀景臺" : planError(w, a, b);
    const av = w.land[a]?.type === "觀景臺" ? sightings(w, a) : [],
      bv = w.land[b]?.type === "觀景臺" ? sightings(w, b) : [];
    const suitable = av.some((n) =>
      bv.some((m) => contrast(themes[topic.selectedIndex], n, m)),
    );
    p.textContent =
      "兩站觀察課 · " +
      (c?.active ? "已排課" : "已停課") +
      " · 保育點 " +
      w.institute!.points +
      (c
        ? "\n手冊 " +
          c.available +
          " 本 · 途中 " +
          c.roster.length +
          " 人\n累計結業 " +
          c.completed +
          " 人 · 未完成 " +
          c.missed +
          " 人"
        : "");
    report.hidden = !current?.lastMiss;
    report.textContent = current?.lastMiss
      ? "最近未完成 · " + courseMiss[current.lastMiss]
      : "";
    const warn =
      message ||
      status ||
      (w.watch?.incident
        ? "安全警報，停止發冊"
        : current?.hold
          ? "暫緩發冊中，在途遊客可繼續觀察"
          : !suitable
            ? "目前視野不符主題，請等待或改線"
            : current?.active && !current.available
              ? "手冊用罄，請補印"
              : !w.open
                ? "請開園迎客"
                : "目前視野符合主題");
    info.textContent =
      "起點 " +
      (av.join("、") || "尚未目擊") +
      " → 終點 " +
      (bv.join("、") || "尚未目擊") +
      "\n" +
      warn;
  }
  for (const el of [from, to, topic]) el.onchange = () => error("");
  refresh(true);
  return () => refresh();
}
