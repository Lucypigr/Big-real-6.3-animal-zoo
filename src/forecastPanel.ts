import type { forecast } from "./forecast.ts";
import { fares, type World } from "./world.ts";

export function forecastPanel(
  w: World,
  head: HTMLElement,
  action: (name: string, run: () => void) => HTMLButtonElement,
  back: () => void,
) {
  head.id = "forecast";
  let worker: Worker | undefined;
  const close = () => {
    worker?.terminate();
    worker = undefined;
  };
  const rows = fares.map((fee) => {
    const b = action("門票 $" + fee, () => {
      w.pricing.fee = fee;
      back();
    });
    b.className = "deck";
    b.dataset.forecast = String(fee);
    b.disabled = true;
    return b;
  });
  const refresh = action("重新試算", run);
  action("返回票價", back);
  function failed() {
    close();
    head.textContent = "試算未完成。可重新試算，或返回票價自行設定。";
    refresh.disabled = false;
  }
  function run() {
    close();
    const time = w.time;
    head.textContent = "正以同一份園區資料試算四種票價…";
    refresh.disabled = true;
    for (const [i, row] of rows.entries()) {
      row.disabled = true;
      row.textContent = "門票 $" + fares[i];
      row.className = "deck";
    }
    try {
      const task = new Worker(
        new URL("./forecast.worker.js" + new URL(import.meta.url).search, import.meta.url),
        { type: "module" },
      );
      worker = task;
      task.onerror = task.onmessageerror = () => {
        if (worker === task) failed();
      };
      task.onmessage = ({
        data,
      }: MessageEvent<ReturnType<typeof forecast>>) => {
        if (task !== worker) return;
        close();
        refresh.disabled = false;
        const best = Math.max(...data.map((row) => row.net));
        head.textContent =
          "第 " +
          Math.floor(time / 10) +
          " 秒快照 · 假設開園 60 秒，員工配置不變。點選票價套用至新遊客。";
        data.forEach(
          (
            {
              fee,
              admissions,
              tickets,
              sales,
              gifts,
              amenities,
              rooms,
              education,
              awards,
              donations,
              rides,
              balloon,
              cable,
              spent,
              sponsored,
              grant,
              repayments,
              net,
              lowest,
              declined,
            },
            i,
          ) => {
            const b = rows[i];
            b.disabled = false;
            b.classList.toggle("on", fee === w.pricing.fee);
            b.setAttribute("aria-pressed", String(fee === w.pricing.fee));
            b.textContent =
              "$" +
              fee +
              "　" +
              (sponsored === undefined ? "" : "含沙盒補貼 $" + sponsored + " · ") +
              (net < 0 ? "淨損 $" + -net : "淨增 $" + net) +
              (net === best ? " · 最高淨額" : "") +
              "\n入園 " +
              admissions +
              " 人 · 票價勸退 " +
              declined +
              " 人\n門票 $" +
              tickets +
              " · 茶飲 $" +
              sales +
              (amenities?" · 公共衛生 $"+amenities:"")+
              (rooms ? " · 旅宿 $" + rooms : "") +
              (education ? " · 現場導覽 $" + education : "") +
              (gifts ? " · 禮品 $" + gifts : "") +
              (awards ? " · 合約與資助 $" + awards : "") +
              (donations ? " · 捐款 $" + donations : "") +
              (balloon?" · 氣球 $"+balloon:"")+
              (cable ? " · 纜車 $" + cable : "") +
              (rides ? " · 車船票 $" + rides : "") +
              " · 支出 $" +
              spent +
              (grant ? " · 自動撥出 $" + grant : "") +
              (repayments ? " · 還本 $" + repayments : "") +
              (lowest < 35 ? "\n資金低點 $" + lowest + "，注意補貨" : "");
          },
        );
      };
      task.postMessage(w);
    } catch {
      failed();
    }
  }
  run();
  return close;
}
