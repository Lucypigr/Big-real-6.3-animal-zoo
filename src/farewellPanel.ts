import type { World } from "./world.ts";
import {
  finalWindow,
  lifespan,
  quietRemaining,
  windowTicks,
} from "./lifetime.ts";
import { request, requestBlock } from "./vet.ts";

type Button = (label: string, run: () => void) => HTMLButtonElement;
export function farewellPanel(
  w: World,
  section: HTMLElement,
  p: HTMLElement,
  action: Button,
  back: () => void,
  attend: (id: number) => void,
  vet: () => void,
) {
  const life = w.life!;
  let offset = 0,
    submittedAt = -1,
    message = "",
    key = "";
  const refresh = () => {
    const list = w.animals
      .filter((a) => finalWindow(w, a))
      .sort((a, b) => lifespan(a) - lifespan(b) || a.id - b.id);
    if (offset >= list.length) offset = 0;
    const page = list.slice(offset, offset + 3);
    const rows = [
      "安寧訪視 · " +
        (life.quiet ? "已開啟" : "已關閉") +
        " · " +
        list.length +
        " 隻",
      "預估壽命最後 120 秒，獸醫到場完成診察後，一園日內可在體力低於 40 時提早休息。食水、換氣及急救優先。",
      "一般巡診也適用。健康時不耗藥，不延長壽命。關閉不會撤銷醫療預約。",
    ];
    if (!list.length)
      rows.push("目前沒有進入照護期的個體。年齡不明時不推算壽命。");
    for (const a of page) {
      const remaining = quietRemaining(w, a);
      const left = Math.ceil(
        (Math.max(life.started! + windowTicks, lifespan(a)) - w.time) / 10,
      );
      const state = !a.health
        ? "病危，請立即治療"
        : remaining
          ? "提早休息剩 " + Math.ceil(remaining / 10) + " 秒"
          : w.vet?.target === a.id
            ? "出診中"
            : w.vet?.orders.includes(a.id)
              ? "候診"
              : !life.quiet
                ? "尚未開啟"
                : requestBlock(w, a.id) || "可預約";
      rows.push(
        a.species +
          " #" +
          a.id +
          " · 體力 " +
          Math.round(a.energy) +
          " · " +
          (left > 0 ? "預估餘 " + left + " 秒" : "延後判定") +
          "\n" +
          state,
      );
    }
    if (message && w.time < submittedAt + 30) rows.push(message);
    const text = rows.join("\n");
    if (p.textContent !== text) p.textContent = text;
    const mode = [
      life.quiet,
      !!w.vet,
      offset,
      list.length,
      ...page.map((a) => [
        a.id,
        !!a.health,
        !!quietRemaining(w, a),
        w.vet?.target === a.id,
        w.vet?.orders.includes(a.id),
      ]),
    ].join();
    if (mode === key) return;
    key = mode;
    section.replaceChildren(p);
    action(life.quiet ? "關閉安寧訪視" : "開啟安寧訪視", () => {
      if (life.quiet) delete life.quiet;
      else life.quiet = true;
      message = "";
      refresh();
    });
    for (const a of page) {
      if (
        life.quiet &&
        w.vet &&
        a.health &&
        !quietRemaining(w, a) &&
        w.vet.target !== a.id &&
        !w.vet.orders.includes(a.id)
      )
        action("預約訪視 #" + a.id, () => {
          submittedAt = w.time;
          message =
            request(w, a.id) || "已排入獸醫候診，請保持通路。";
          refresh();
        });
      action((a.health ? "查看照護 #" : "緊急照護 #") + a.id, () =>
        attend(a.id),
      );
    }
    if (offset)
      action("上三隻", () => {
        offset -= 3;
        message = "";
        refresh();
      });
    if (offset + 3 < list.length)
      action("下三隻", () => {
        offset += 3;
        message = "";
        refresh();
      });
    action("獸醫巡診", vet);
    action("返回生命紀念簿", back);
  };
  refresh();
  return refresh;
}
