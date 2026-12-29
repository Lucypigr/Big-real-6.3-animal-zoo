import { alarm } from "./safety.ts";
import { tick, type World } from "./world.ts";
export function drillForecast(source: World) {
  const w = structuredClone(source);
  const error = alarm(w);
  if (error) return { error };
  const e = w.watch!.incident!,
    id = e.id;
  const a = w.animals.find((a) => a.id === id)!;
  const start = a.health;
  let minimum = w.cash,
    low = start,
    first = "";
  for (let i = 0; i < 900 && w.watch?.incident; i++) {
    tick(w);
    minimum = Math.min(minimum, w.cash);
    if (a.health < low) {
      low = a.health;
      first ||= a.thirst > 90 ? "口渴" : a.hunger > 90 ? "飢餓" : "健康下降";
    }
  }
  return {
    elapsed: w.time - source.time,
    id,
    name: a.species,
    minimum,
    low,
    first,
    drop: start - low,
    visitors: e.visitors,
    complete: !w.watch?.incident,
    refuge: w.shelters?.sheltered ?? 0,
  };
}

export function forecastDrillButton(
  w: World,
  button: HTMLButtonElement,
  show: (text: string) => void,
) {
  let task: Worker | undefined;
  const close = () => {
    task?.terminate();
    task = undefined;
    observer.disconnect();
    button.disabled = false;
  };
  const observer = new MutationObserver(() => {
    if (!button.isConnected) close();
  });
  const failed = () => {
    close();
    show("試演未完成，請重試。");
  };
  button.onclick = () => {
    if (task) return;
    const snapshot = w.time;
    try {
      const worker = (task = new Worker(
        new URL(
          "./forecast.worker.js" + new URL(import.meta.url).search,
          import.meta.url,
        ),
        { type: "module" },
      ));
      button.disabled = true;
      observer.observe(button.parentNode!, { childList: true });
      worker.onerror = worker.onmessageerror = failed;
      worker.onmessage = ({
        data,
      }: MessageEvent<ReturnType<typeof drillForecast>>) => {
        if (worker !== task) return;
        close();
        if (data.error !== undefined) return show(data.error);
        const {
          id,
          name,
          minimum,
          elapsed,
          drop,
          first,
          visitors,
          complete,
          refuge,
        } = data;
        show(
          "第 " +
            (snapshot / 10).toFixed(1) +
            " 秒試演 · " +
            (complete ? elapsed / 10 + " 秒結案" : "90 秒仍未結案") +
            " · " +
            visitors +
            " 人" +
            (complete ? "，其中入所 " + refuge + " 人" : "") +
            "\n最低現金 $" +
            minimum +
            (minimum < 0 ? "，建議先籌措周轉金" : "") +
            "\n" +
            name +
            " #" +
            id +
            (drop > 0
              ? " · " + first + "，健康減 " + drop.toFixed(1) + "，建議稍後再試"
              : " · 健康未下降") +
            "。試演期間無手動介入，時間推進後請重新試算。",
        );
      };
      worker.postMessage({ kind: "drill", world: w });
      show("正在園區副本試演，最多 90 秒園區時間…");
    } catch {
      failed();
    }
  };
}
