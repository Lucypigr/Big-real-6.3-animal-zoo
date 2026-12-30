import { census, setLimit } from "./population.ts";
import type { World, Species } from "./world.ts";

export function populationPanel(
  w: World,
  section: HTMLElement,
  p: HTMLElement,
  action: (label: string, click: () => void) => HTMLButtonElement,
  back: () => void,
) {
  let refresh = () => {};
  function list() {
    section.replaceChildren(p);
    section.scrollTop = 0;
    const names = new Set<Species>([
      ...w.animals.map((a) => a.species),
      ...(Object.keys(w.limits ?? {}) as Species[]),
    ]);
    if (w.institute?.current) names.add(w.institute.current.species);
    p.textContent =
      "本園族群上限\n在園和預留合計。每個繁育計畫和每趟在途護送各留一隻，遷入家系按活體數計。";
    action("返回家譜", back);
    const rows = [...names].map((name) => {
      const b = action("", () => detail(name));
      return () => {
        const { used, limit } = census(w, name);
        const text = name + " · " + used + " / " + (limit ?? "不限");
        if (b.textContent !== text) b.textContent = text;
      };
    });
    refresh = () => rows.forEach((draw) => draw());
    refresh();
  }
  function detail(name: Species) {
    section.replaceChildren(p);
    section.scrollTop = 0;
    let note = "";
    const adjust = (delta: number) => {
      const { used, limit } = census(w, name);
      note = setLimit(
        w,
        name,
        delta === 0 ? undefined : Math.max(1, limit ?? used) + delta,
      );
      refresh();
    };
    action("減少一隻", () => adjust(-1));
    action("增加一隻", () => adjust(1));
    action("依現況封頂", () => {
      note = setLimit(w, name, Math.max(1, census(w, name).used));
      refresh();
    });
    action("解除上限", () => adjust(0));
    action("返回族群清單", list);
    action("返回家譜", back);
    refresh = () => {
      const { live, broods, arriving, used, limit } = census(w, name);
      const text = [
        name + " · 本園上限 " + (limit ?? "不限"),
        "在園 " + live + " · 繁育預留 " + broods + " · 護送預留 " + arriving,
        limit === undefined
          ? "未設定物種上限"
          : "可新增 " + (limit - used) + " 隻",
        "立即生效。未設限時從現有數量起調，最低一隻。既有繁育及護送可完成，仍須符合棲地與照護條件。",
        note,
      ]
        .filter(Boolean)
        .join("\n");
      if (p.textContent !== text) p.textContent = text;
    };
    refresh();
  }
  list();
  return () => refresh();
}
