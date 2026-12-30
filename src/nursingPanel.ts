import { pairVisit, visitNote } from "./pairVisit.ts";
import { growth } from "./growth.ts";
import { mammalCare, nursingStatus, hasMeal } from "./nursing.ts";
import type { World } from "./world.ts";
type Animal = World["animals"][number];

export function nursingPanel(
  w: World,
  section: HTMLElement,
  p: HTMLElement,
  action: (label: string, click: () => void) => HTMLButtonElement,
  back: () => void,
  select: (a: Animal) => void,
  visit: (a: Animal) => void,
  watch: (child: number, dam: number) => void,
) {
  const roster = () =>
    w.animals.filter(
      (a) =>
        a.parents &&
        mammalCare(a.species) &&
        growth(a, w.time).stage === "幼年",
    );
  let current: number | undefined;
  let previous = "";
  let repaint: () => void;
  const find = (id: number) => w.animals.find((a) => a.id === id);
  const button = (name: string, click: () => void) => {
    const b = action(name, click);
    b.className = "deck";
    return b;
  };
  const describe = (a: Animal) =>
    "飢餓 " +
    Math.floor(a.hunger) +
    " · 口渴 " +
    Math.floor(a.thirst) +
    " · 體力 " +
    Math.floor(a.energy) +
    " · 健康 " +
    Math.floor(a.health);
  function draw(children: Animal[]) {
    section.replaceChildren(p);
    section.scrollTop = 0;
    const child = children.find((a) => a.id === current);
    if (!child) {
      current = undefined;
      action("返回家譜", back);
      action(w.nursing ? "停用母乳照護" : "啟用母乳照護", () => {
        if (w.nursing) delete w.nursing;
        else w.nursing = true;
        draw(roster());
      });
      const rows = children.map((c) => {
        const b = button("", () => {
          current = c.id;
          draw(roster());
        });
        return () => {
          const text =
            c.species +
            " 幼體 #" +
            c.id +
            " · 母獸 #" +
            c.parents!.dam +
            "\n" +
            nursingStatus(w, find(c.parents!.dam), c);
          if (b.textContent !== text) b.textContent = text;
        };
      });
      repaint = () => {
        const text =
          "母幼巡查 · " +
          (w.nursing ? "已開啟" : "未開啟") +
          "\n" +
          (rows.length
            ? "選取幼體查看雙方需求與上一餐。"
            : "目前沒有園內出生、仍在幼年的哺乳動物。");
        if (p.textContent !== text) p.textContent = text;
        rows.forEach((update) => update());
      };
    } else {
      const dam = find(child.parents!.dam);
      action("返回巡查", () => {
        current = undefined;
        draw(roster());
      });
      let feedback="", feedbackUntil=0;
      if (dam) action("母幼一起預約巡診", () => {
        feedback=pairVisit(w,child.id);
        feedbackUntil=w.time+60;
        repaint();
      });
      if (dam) action("追蹤母幼", () => watch(child.id, dam.id));
      action("幼體家譜", () => select(child));
      if (dam) {
        action("母獸家譜", () => select(dam));
        action("母獸巡診", () => visit(dam));
      }
      action("幼體巡診", () => visit(child));
      repaint = () => {
        const record = child.journal
          ?.slice()
          .reverse()
          .find((e) => e.kind === "接受哺乳" && e.value === child.parents!.dam);
        const text = [
          child.species + " · 幼體 #" + child.id,
          nursingStatus(w, dam, child),
          ...(feedback&&w.time<feedbackUntil?[feedback]:[]),
          "幼體 · "+visitNote(w,child.id),
          describe(child),
          ...(dam
            ? [
                "母獸 #" +
                  dam.id +
                  " · " +
                  (hasMeal(dam) ? "已有餐食" : "尚無可分餐食"),
                describe(dam),
                "母獸 · "+visitNote(w,dam.id),
              ]
            : []),
          record
            ? "上次哺乳 · " + Math.floor((w.time - record.at) / 10) + " 秒前"
            : "近期尚無哺乳紀錄",
          "每餐限一次。母幼接觸滿 1 秒時判定，幼體飢餓減少 15，母獸增加 15。幼體也能自行取食。",
        ].join("\n");
        if (p.textContent !== text) p.textContent = text;
      };
    }
    repaint();
  }
  function refresh() {
    const children = roster();
    const key = children
      .map((c) => c.id + "/" + (find(c.parents!.dam)?.id ?? "-"))
      .join(",");
    if (!previous || previous !== "list" + key) {
      previous = "list" + key;
      draw(children);
    } else repaint();
  }
  refresh();
  return refresh;
}
