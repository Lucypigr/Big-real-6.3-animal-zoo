import type { World } from "./world.ts";
import { expedite, type triage } from "./triage.ts";
export function triagePanel(
  w: World,
  p: HTMLElement,
  action: (name: string, run: () => void) => HTMLButtonElement,
  back: () => void,
  attend: (id: number) => void,
  vet: () => void,
  notify: (s: string) => void,
) {
  let task: Worker | undefined;
  const close = () => {
    task?.terminate();
    task = undefined;
  };
  const snapshot = JSON.stringify(w);
  const apply = action("確認急診排序", () => {
    if (snapshot !== JSON.stringify(w)) return fail("園況已變更，請返回重試");
    const { front } = expedite(w);
    back();
    notify(
      "已優先預約 " + front.map((i) => "#" + i).join("、") + " · 按繼續派工",
    );
  });
  apply.hidden = true;
  action("返回生命紀念簿", back);
  action("獸醫巡診", vet);
  function fail(message: string) {
    close();
    apply.hidden = true;
    p.textContent = message + "。未改動排程。";
  }
  p.textContent = "急診試算 · 正在比較兩種排程，園區維持暫停。";
  try {
    const worker = new Worker(
      new URL(
        "./forecast.worker.js" + new URL(import.meta.url).search,
        import.meta.url,
      ),
      { type: "module" },
    );
    task = worker;
    worker.onerror = worker.onmessageerror = () => {
      if (task === worker) fail("試算失敗，請返回重試");
    };
    worker.onmessage = ({ data }: { data: ReturnType<typeof triage> }) => {
      if (task !== worker) return;
      close();
      const v = w.vet;
      const lines = [
        "急診試算 · 原排程 → 優先預約",
        "依最早期限排序，保留正在進行的出診。以 1× 推算至首次治療或期限，高齡壽命不會延長。",
      ];
      if (!v) lines.push("尚未聘請獸醫，請立即手動照護或聘任後重試。");
      else
        lines.push(
          v.zone +
            " · 藥料 " +
            v.stock +
            " 份 · 器材餘 " +
            (4 - v.wear) +
            " 次" +
            (v.duty ? "" : " · 排休中"),
        );
      for (const row of data.rows) {
        lines.push(
          row.species +
            " #" +
            row.id +
            " · 剩 " +
            row.seconds +
            " 秒" +
            (row.reason ? " · " + row.reason : ""),
          row.original + " → " + row.priority,
        );
        action("立即照護 #" + row.id, () => attend(row.id));
      }
      lines.push(
        data.changed
          ? "確認只調整預約。預計趕不及請立即照護。"
          : "無可變更的預約。可直接照護或調整值班。",
      );
      p.textContent = lines.join("\n");
      apply.hidden = !data.changed;
    };
    worker.postMessage({ kind: "triage", world: w });
  } catch {
    fail("無法啟動試算");
  }
  return close;
}
