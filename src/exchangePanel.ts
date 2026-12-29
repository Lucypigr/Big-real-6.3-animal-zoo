import { fileLimit } from "./storage.ts";
import { exchange, unpack } from "./exchange.ts";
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
  function download(scenario?: {
    stage: number;
    region: number;
    seed: number;
  }) {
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
    chapters.map((c) => c[0]),
    w.expedition?.stage ?? 0,
  );
  const region = choose("地圖", regions, w.expedition?.region ?? 0);
  const seed = field("種子", String(w.expedition?.seed ?? w.seed >>> 0), 10);
  settings.append(seed.parentElement!);
  settings.append(
    action("匯出挑戰情境", () => {
      if (!/^\d{1,10}$/.test(seed.value) || Number(seed.value) > 0xffffffff) {
        msg.textContent = "種子請填 0 至 4294967295 的整數";
        return;
      }
      download({
        stage: stage.selectedIndex,
        region: region.selectedIndex,
        seed: Number(seed.value),
      });
    }),
  );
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
