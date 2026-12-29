import { displaySpecies, type World } from "./world.ts";
import { adFee, results, running, stopAds, promote } from "./marketing.ts";
type Action = (
  title: string,
  run: () => void,
  on?: boolean,
) => HTMLButtonElement;
export function marketingPanel(
  w: World,
  p: HTMLElement,
  action: Action,
  back: () => void,
  clear: () => void,
) {
  const parent = p.parentElement!;
  let note = "",
    last = "",
    tick = -1;
  function run(error: string) {
    note = error;
    if (!error) clear();
    last = "";
    update();
  }
  function update() {
    if (last && tick === w.time) return;
    tick = w.time;
    const c = w.campaign,
      active = running(w),
      data = c && results(c),
      waiting = data?.pending;
    const options = active || waiting ? [] : [...displaySpecies(w)];
    const key = JSON.stringify([active, !!waiting, options]);
    if (key !== last) {
      last = key;
      parent.replaceChildren(p);
      parent.scrollTop = 0;
      if (active) action("停止發券", () => run(stopAds(w)));
      else
        for (const n of options) {
          action(n + " 原價邀請", () => run(promote(w, n, 0)));
          action(n + " 折 $10", () => run(promote(w, n, 10)));
        }
      action("返回票價", back);
    }
    const text = [
      note,
      "物種招客 · 門票 $" + w.pricing.fee + " · 現金 $" + w.cash,
      ...(c && data
        ? [
            c.species +
              " · " +
              (active ? "邀請中" : waiting ? "等待離園" : "已結束") +
              " · " +
              c.waves.length +
              "/10 批 · " +
              (c.discount ? "折 $10" : "原價"),
            "入園 " +
              data.entered +
              " 人 · 在園 " +
              waiting +
              " 人 · 超價 " +
              data.denied +
              " 人",
            "無可看席位 " +
              data.unavailable +
              " 人 · 休園或天候 " +
              data.closed +
              " 人",
            "離園 " +
              c.left +
              " 人 · 看見主題 " +
              c.seen +
              " 人" +
              (c.left ? " · " + (c.stars / c.left).toFixed(1) + " 星" : ""),
            "本期票款 $" +
              data.sales +
              " − 宣傳 $" +
              adFee +
              " = $" +
              (data.sales - adFee),
            "只計受邀票款，未扣園務成本或一般客流損失。",
            ...(data.unavailable
              ? ["可增建能看到" + c.species + "的觀景臺。"]
              : []),
            ...(data.denied ? ["可調低門票或下期改用折扣。"] : []),
          ]
        : []),
      active
        ? "新票價於購票時套用。停止發券不退費。"
        : waiting
          ? "待本期遊客離園可再招客。"
          : "每期 $" +
            adFee +
            "，約 48 秒邀請 10 批。選下方票券即付款，只吸引看得到主題動物的客群。折扣隨當時門票扣除，休園、天候不佳或滿席可能損失客流。停發不退費。",
      !active && !waiting && !options.length ? "請接通可見動物的觀景臺。" : "",
    ]
      .filter(Boolean)
      .join("\n");
    if (p.textContent !== text) p.textContent = text;
  }
  update();
  return update;
}
