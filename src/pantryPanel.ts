import {
  balance,
  cancelPack,
  feeds,
  packPrice,
  requestPack,
  reservePack,
  releasePack,
} from "./pantry.ts";
import type { World } from "./world.ts";

export function pantryPanel(
  w: World,
  heading: HTMLElement,
  action: (name: string, fn: () => void) => HTMLButtonElement,
  back: () => void,
  changed: () => void,
) {
  const msg = document.createElement("small");
  heading.after(msg);
  action("返回入口倉", back);
  function apply(text: string) {
    changed();
    msg.textContent = text;
    refresh();
  }
  const rows = feeds.map((f) => {
    const buy = action("", () => {
      const pending = w.depot?.pantry?.[f]?.remaining;
      apply(
        pending
          ? cancelPack(w, f) || "已撤單，未扣款"
          : requestPack(w, f) || "已下單，到貨扣款",
      );
    });
    const book = action("", () =>
      apply("已預約 " + reservePack(w, f) + " 份，個體活動紀錄可取消"),
    );
    buy.className = book.className = "deck";
    const release = action("", () =>
      apply("已釋出 " + releasePack(w, f) + " 份，留在倉內供下次使用"),
    );
    return { f, buy, book, release };
  });
  function refresh() {
    const text =
      "加強餐食材 · 每類最多 8 份\n" +
      (w.depot?.active
        ? "四份收三份價，3 秒到貨扣照護費。"
        : "請先啟用入口倉。在途仍收貨。") +
      "按動物清單順序留餐，到臺才用，仍需普通飼料。";
    if (heading.textContent !== text) heading.textContent = text;
    for (const { f, buy, book, release } of rows) {
      const bin = w.depot?.pantry?.[f];
      const { stock, held, free, eligible } = balance(w, f);
      const qty = Math.min(free, eligible);
      const price = packPrice(f);
      const order = bin?.remaining
        ? "撤單 " + f + " · " + Math.ceil(bin.remaining / 10) + " 秒"
        : "訂" + f + "四份 $" + price;
      const status = bin?.declined
        ? "前批缺款未收"
        : stock > 4
          ? "空間不足"
          : w.cash < price
            ? "經費不足"
            : "";
      const caption =
        order +
        "\n" +
        (status ? status + " · " : "") +
        "庫存 " +
        stock +
        " · 已留 " +
        held;
      if (buy.textContent !== caption) buy.textContent = caption;
      buy.disabled =
        !bin?.remaining && (!w.depot?.active || stock > 4 || w.cash < price);
      const reserve =
        (qty ? "預約" + f + " " + qty + " 份" : "沒有可用" + f) +
        "\n可用 " +
        free +
        " · 可約 " +
        eligible +
        " 隻";
      if (book.textContent !== reserve) book.textContent = reserve;
      book.disabled = !qty;
      book.hidden = !eligible;
      release.hidden = !held;
      const cancel = "釋出" + f + "預約 " + held + " 份";
      if (release.textContent !== cancel) release.textContent = cancel;
    }
  }
  refresh();
  return refresh;
}
