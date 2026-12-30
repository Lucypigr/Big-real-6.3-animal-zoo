import { trayCost, waterTrialEligible } from "./rearing.ts";
import { familySpace } from "./family.ts";
import { toolCost, catalog } from "./world.ts";
import { location } from "./plots.ts";
import type { projectRearing, trialTrays } from "./rearing.ts";
import type { World } from "./world.ts";
type Result = ReturnType<typeof projectRearing>;
const clock = (steps: number) =>
  Math.floor(steps / 600) + " 分 " + ((steps % 600) / 10).toFixed(1) + " 秒";
export function rearingPanel(
  w: World,
  first: number,
  second: number,
  head: HTMLElement,
  action: (s: string, f: () => void) => HTMLButtonElement,
  confirm: () => string,
  back: () => void,
  build: (tile: number, from?: number, water?: boolean) => boolean,
) {
  let task: Worker | undefined;
  const close = () => {
    task?.terminate();
    task = undefined;
  };
  const snapshot = JSON.stringify(w);
  const subject = w.animals.find((a) => a.id === first)!;
  const species = subject.species;
  const title = species + " #" + first + " × #" + second + " · 成年試算\n";
  const yes = action("確認配對", () => {
    if (snapshot !== JSON.stringify(w)) {
      fail("園區狀態已變更，請返回重選。");
      return;
    }
    const error = confirm();
    if (error) fail(error);
  });
  let trial: ReturnType<typeof trialTrays>,
    baseline = 0;
  let description = "";
  const { space, demand } = familySpace(w, subject);
  const move = space === demand;
  let water = false;
  let cost = trayCost(move);
  const compare = action(move ? "比較移設食臺" : "比較增設食臺", () =>
    run(true),
  );
  const construct = action("建食臺", () => {
    if (
      !trial ||
      JSON.stringify(w) !== snapshot ||
      !build(trial.tile, trial.from, water)
    )
      fail("施工條件已變動，請返回重試。");
  });
  const retry = action("重新試算", () => run());
  action("返回繁育", back);
  function fail(error: string) {
    close();
    head.textContent = title + error;
    yes.disabled = true;
    retry.disabled = false;
  }
  function run(trays = false) {
    trial = undefined;
    compare.hidden = construct.hidden = true;
    close();
    yes.disabled = retry.disabled = true;
    head.textContent = title + "正在模擬。可返回取消，實際園區維持暫停。";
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
        if (task === worker) fail("試算失敗，可重試。尚未配對。");
      };
      if (trays) {
        const item = water ? "飲水池" : "食臺";
        worker.onmessage = ({ data }) => {
          if (task !== worker) return;
          if (data.n) {
            head.textContent =
              title + "正在比較第 " + data.n + " 處" + item + "配置…";
            return;
          }
          close();
          trial = data.trial;
          yes.disabled = false;
          yes.textContent = "維持原配置配對";
          if (!trial || trial.health <= baseline) {
            head.textContent =
              title +
              (water
                ? "未找到提高最低健康且全程不透支的飲水池配置。\n"
                : move
                  ? "未找到能提高最低健康且全程不透支的移設方案。請檢查配送或先擴建。\n"
                  : "未找到能提高最低健康且全程不透支的配置。請檢查空間與資金。\n") +
              description;
            return;
          }
          const from = trial.from;
          const dest = location(trial.tile);
          head.textContent =
            title +
            (from === undefined
              ? "增設 " + dest + " " + item + " · $" + cost
              : "食臺 " +
                location(from) +
                " → " +
                dest +
                " · $" +
                cost +
                "\n拆除 $" +
                toolCost("拆除") +
                "，重建 $" +
                toolCost("食臺") +
                "。原有 " +
                w.land[from].stock +
                " 份飼料不移轉。") +
            "\n最低健康 " +
            baseline.toFixed(1) +
            " → " +
            trial.health.toFixed(1) +
            " · 最低餘額 $" +
            trial.lowest +
            " · 期末 $" +
            trial.cash +
            "\n施工後請另行配對。\n原配置 · " +
            description;
          construct.textContent =
            (from === undefined
              ? "建 " + dest + " " + item
              : "拆 " + location(from) + " 建 " + dest) +
            " $" +
            cost;
          construct.hidden = false;
        };
        worker.postMessage({
          kind: water ? "water" : "trays",
          world: w,
          first,
          second,
        });
        return;
      }
      worker.onmessage = ({
        data,
      }: MessageEvent<{ progress: number } | { result: Result }>) => {
        if (task !== worker) return;
        if ("progress" in data) {
          head.textContent =
            title + "已推演 " + clock(data.progress) + "。返回可取消。";
          return;
        }
        const r = data.result;
        if (r.error !== "" || r.steps === undefined) {
          fail(r.error);
          return;
        }
        close();
        const lines = [
          r.outcome + " · " + clock(r.steps),
          "最低餘額 $" + r.lowest + " · 期末 $" + r.cash,
          "雙親及子代最低健康 " +
            r.minHealth.toFixed(1) +
            " · 最高飢餓 " +
            r.maxHunger.toFixed(1),
        ];
        if (r.born !== undefined)
          lines.splice(1, 0, "預計出生於 " + clock(r.born) + " 後");
        if (r.firstDebt !== undefined)
          lines.push(
            "首次赤字 " + clock(r.firstDebt) + " · 請保留薪資與補給費。",
          );
        if (r.firstHunger !== undefined)
          lines.push(
            "飢餓超過 85 於 " + clock(r.firstHunger) + " · 請查食臺與配送。",
          );
        if (r.firstLoss !== undefined && r.warning) {
          const q = r.warning;
          lines.push(
            "首次健康低於 100 於 " +
              clock(r.firstLoss) +
              " · #" +
              q.id +
              " " +
              q.action,
            (q.action === "進食" || q.action === "飲水" ? "回補前飢餓 " : "當時飢餓 ") +
              q.hunger.toFixed(1) +
              " · 口渴 " +
              q.thirst.toFixed(1) +
              " · 剩餘可達存糧 " +
              q.stock +
              " 份",
            q.thirst > 90
              ? "請檢查飲水路線與岸邊擁擠。"
              : q.hunger > 90
                ? q.stock
                  ? "仍有存糧，請查食臺周邊動線與避讓。"
                  : "請檢查飼料預算與補給通道。"
                : "請檢查健康與棲地福利。",
          );
        }
        lines.push(
          "按目前配置推演，不含後續手動操作。時間以 1× 計，確認後才配對。",
        );
        description = lines.join("\n");
        head.textContent = title + description;
        baseline = r.minHealth;
        water =
          waterTrialEligible(species) &&
          !!r.warning &&
          r.warning.thirst > 90;
        cost = water ? toolCost("池塘") : trayCost(move);
        if (water) {
          if (space < demand + Number(catalog[species].domain === "飛行"))
            head.textContent += "\n請先擴建棲地，預留飲水池空間。";
          else if (w.cash < cost)
            head.textContent += "\n增設飲水池需 $" + cost + "，請先累積資金。";
          else {
            compare.textContent = "比較增設飲水池";
            compare.hidden = false;
          }
        } else if (
          species &&
          catalog[species].domain !== "水生" &&
          r.warning &&
          r.warning.hunger > 90 &&
          r.warning.stock > 0
        ) {
          if (space < demand) head.textContent += "\n請先擴建棲地。";
          else if (w.cash < cost)
            head.textContent +=
              "\n" +
              (move ? "移設" : "增設") +
              "食臺需 $" +
              cost +
              "，請先累積資金。";
          else if (move) {
            head.textContent +=
              "\n活動空間剛好足夠，可試算移設食臺，保留成年空間。";
            compare.hidden = false;
          } else compare.hidden = false;
        }
        yes.disabled = false;
      };
      worker.postMessage({ kind: "rearing", world: w, first, second });
    } catch {
      fail("無法啟動試算，請返回或重試。");
    }
  }
  run();
  return close;
}
