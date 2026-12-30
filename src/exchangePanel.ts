import { metrics, type Metric } from "./customChallenge.ts";
import { fileLimit } from "./storage.ts";
import { exchange, unpack, type Scenario } from "./exchange.ts";
import { chapters, regions } from "./expedition.ts";
import type { World } from "./world.ts";

export function exchangePanel(
  w: World,
  p: HTMLElement,
  action: (name: string, fn: () => void, on?: boolean) => HTMLButtonElement,
  load: (v: World) => void,
  back: () => void,
) {
  p.textContent =
    "離線交換 · 園區包含所有分園及進度。挑戰只分享任務與地形種子。署名為自填，請勿提供私人資訊。";
  const form = document.createElement("div");
  form.className = "exchange";
  p.after(form);
  function field(title: string, initial: string, max: number) {
    const label = document.createElement("label"),
      input = document.createElement("input");
    label.textContent = title;
    input.value = initial;
    input.maxLength = max;
    label.append(input);
    form.append(label);
    return input;
  }
  const title = field("作品名稱", "我的霧溪谷", 40),
    author = field("署名", "匿名園長", 24);
  const msg = document.createElement("p");
  msg.setAttribute("role", "status");
  form.after(msg);
  function download(scenario?: Scenario) {
    try {
      version++;
      candidate = undefined;
      confirmButton.hidden = true;
      const raw = exchange(w, title.value, author.value, scenario);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([raw], { type: "application/json" }),
      );
      a.download = (scenario ? "挑戰" : "園區") + "-" + w.time + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      msg.textContent = "已產生 " + a.download + "，可用檔案分享。";
    } catch (e) {
      msg.textContent = (e as Error).message;
    }
  }
  action("匯出署名園區", () => download());
  const settings = document.createElement("details");
  const summary = document.createElement("summary");
  summary.textContent = "設計限時挑戰";
  settings.append(summary);
  form.append(settings);
  function choose(name: string, options: readonly string[], value: number) {
    const label = document.createElement("label"),
      select = document.createElement("select");
    label.textContent = name;
    select.setAttribute("aria-label", name);
    for (const item of options) select.add(new Option(item));
    select.selectedIndex = value;
    label.append(select);
    settings.append(label);
    return select;
  }
  const stage = choose(
    "挑戰",
    [...chapters.map((c) => c[0]), "自訂任務"],
    w.expedition?.custom ? chapters.length : (w.expedition?.stage ?? 0),
  );
  const region = choose("地圖", regions, w.expedition?.region ?? 0);
  const seed = field("種子", String(w.expedition?.seed ?? w.seed >>> 0), 10);
  settings.append(seed.parentElement!);
  const current = w.expedition?.custom;
  const editor = document.createElement("div");
  settings.append(editor);
  const seconds = field("限時秒數", String(current?.seconds ?? 180), 4);
  seconds.inputMode = "numeric";
  editor.append(seconds.parentElement!);
  const note = document.createElement("p");
  note.textContent = "30–1250 秒內同時完成一至三項。請試玩確認難度後再分享。";
  editor.append(note);
  const keys = Object.keys(metrics) as Metric[];
  const rows = [0, 1, 2].map((i) => {
    const g = current?.goals[i];
    const choice = choose(
      "目標" + (i + 1),
      ["不使用", ...keys],
      g ? keys.indexOf(g[0]) + 1 : i ? 0 : 1,
    );
    const amount = field("數量" + (i + 1), String(g?.[1] ?? (i ? 1 : 8)), 4);
    amount.inputMode = "numeric";
    editor.append(choice.parentElement!, amount.parentElement!);
    const sync = () => {
      amount.parentElement!.hidden = !choice.selectedIndex;
      amount.disabled = !choice.selectedIndex;
      if (choice.selectedIndex)
        amount.placeholder = "1–" + metrics[keys[choice.selectedIndex - 1]];
    };
    choice.onchange = sync;
    sync();
    return { choice, amount };
  });
  stage.onchange = () => {
    editor.hidden = stage.selectedIndex !== chapters.length;
  };
  editor.hidden = stage.selectedIndex !== chapters.length;
  function design(play: boolean) {
    ++version;
    candidate = undefined;
    confirmButton.hidden = true;
    try {
      if (!/^\d{1,10}$/.test(seed.value) || Number(seed.value) > 0xffffffff)
        throw Error("種子請填 0 至 4294967295 的整數");
      const scenario: Scenario = {
        stage: stage.selectedIndex,
        region: region.selectedIndex,
        seed: Number(seed.value),
      };
      if (stage.selectedIndex === chapters.length) {
        const integer = (v: string) => (/^\d+$/.test(v) ? Number(v) : 0);
        scenario.stage = 0;
        scenario.custom = {
          seconds: integer(seconds.value),
          goals: rows
            .filter((r) => r.choice.selectedIndex)
            .map((r) => [
              keys[r.choice.selectedIndex - 1],
              integer(r.amount.value),
            ]),
        };
      }
      if (!play) return download(scenario);
      const output = unpack(exchange(w, title.value, author.value, scenario));
      candidate = output.world;
      msg.textContent =
        output.info + "\n開啟會更新「切換前」備份，手動存檔保留。";
      settings.open = false;
      confirmButton.hidden = false;
    } catch (e) {
      msg.textContent = (e as Error).message;
    }
  }
  settings.append(
    action("預覽試玩", () => design(true)),
    action("匯出挑戰情境", () => design(false)),
  );
  form.addEventListener("input", () => {
    ++version;
    candidate = undefined;
    confirmButton.hidden = true;
    msg.textContent = "";
  });
  let candidate: World | undefined,
    version = 0;
  const confirmButton = action(
    "備份並開啟",
    () => {
      if (candidate) load(candidate);
    },
    true,
  );
  confirmButton.hidden = true;
  action("選擇交換檔", () => {
    const id = ++version;
    candidate = undefined;
    confirmButton.hidden = true;
    msg.textContent = "";
    const file = document.createElement("input");
    file.type = "file";
    file.accept = ".json";
    file.onchange = async () => {
      const data = file.files?.[0];
      if (!data) return;
      try {
        if (data.size > fileLimit) throw Error("交換檔超過 3 MB");
        const raw = await data.text();
        if (id !== version || !form.isConnected) return;
        const result = unpack(raw);
        candidate = result.world;
        msg.textContent =
          result.info + "\n開啟會更新「切換前」備份，手動存檔保留。";
        confirmButton.hidden = false;
      } catch (e) {
        if (id === version)
          msg.textContent = "未載入 · " + (e as Error).message;
      }
    };
    file.click();
  });
  action("返回存檔", back);
}
