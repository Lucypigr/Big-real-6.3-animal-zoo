import type { nature } from "./sound.ts";
import type { Cue } from "./soundscape.ts";

const key = "biosphere.accessibility.1";
const defaults = () => ({
  font: 15,
  spacious: false,
  contrast: false,
  reduced: false,
  captions: false,
  volume: 60,
});
type Options = ReturnType<typeof defaults>;
type Mixer = ReturnType<typeof nature>;
type Action = (
  name: string,
  fn: () => void,
  pressed?: boolean,
) => HTMLButtonElement;
export function restoreOptions(raw: string | null): Options {
  const prefs = defaults();
  try {
    const data = JSON.parse(raw || "null");
    if ([15, 17, 19].includes(data?.font)) prefs.font = data.font;
    for (const k of ["spacious", "contrast", "reduced", "captions"] as const)
      if (typeof data?.[k] === "boolean") prefs[k] = data[k];
    if (
      Number.isInteger(data?.volume) &&
      data.volume >= 0 &&
      data.volume <= 100 &&
      data.volume % 5 === 0
    )
      prefs.volume = data.volume;
  } catch {
    /* Damaged device preferences must not stop the park from loading. */
  }
  return prefs;
}
const cues: Record<Cue, string> = {
  step: "腳步聲",
  wing: "拍翼聲",
  splash: "水花聲",
  sip: "飲水聲",
  bite: "咀嚼聲",
  cup: "茶杯碰響",
  build: "施工聲",
};
export function accessibility(audio: Mixer) {
  let prefs = defaults();
  try {
    prefs = restoreOptions(localStorage.getItem(key));
  } catch {}
  const badge = document.createElement("div");
  badge.id = "ear";
  badge.setAttribute("role", "status");
  badge.hidden = true;
  document.body.append(badge);
  let expiry: number | undefined,
    previous = -Infinity;
  function subtitle(cue: Cue, pan: number) {
    const now = performance.now();
    // Avoid a language burst from a busy path. Deliberate construction has priority.
    if (cue !== "build" && now - previous < 1200) return;
    previous = now;
    badge.textContent =
      (pan < -0.36 ? "左側 · " : pan > 0.36 ? "右側 · " : "") + cues[cue];
    badge.hidden = false;
    clearTimeout(expiry);
    expiry = window.setTimeout(() => (badge.hidden = true), 1800);
  }
  const system = matchMedia("(prefers-reduced-motion: reduce)");
  const reduced = () => prefs.reduced || system.matches;
  let camera: { inertia: number; panningInertia: number } | undefined;
  let inertia = 0,
    panning = 0;
  function motion() {
    if (!camera) return;
    camera.inertia = reduced() ? 0 : inertia;
    camera.panningInertia = reduced() ? 0 : panning;
  }
  function bind(c: NonNullable<typeof camera>) {
    camera = c;
    inertia = c.inertia;
    panning = c.panningInertia;
    motion();
    system.addEventListener?.("change", motion);
  }
  function apply() {
    const b = document.body;
    b.style.setProperty("--reading-size", prefs.font + "px");
    b.classList.toggle("large-print", prefs.font > 15);
    b.classList.toggle("reading", prefs.spacious);
    b.classList.toggle("ink", prefs.contrast);
    motion();
    audio.volume(prefs.volume);
    audio.caption(prefs.captions ? subtitle : undefined);
    if (!prefs.captions) {
      clearTimeout(expiry);
      badge.hidden = true;
    }
  }
  apply();
  function persist() {
    try {
      localStorage.setItem(key, JSON.stringify(prefs));
      return true;
    } catch {
      return false;
    }
  }
  function volume(level: number) {
    audio.volume(level);
    prefs.volume = audio.level;
    return persist();
  }
  function panel(
    section: HTMLElement,
    p: HTMLElement,
    action: Action,
    back: () => void,
  ) {
    p.id = "access";
    p.textContent = "閱讀與輔助 · 設定套用到這台裝置，切換園區仍保留。";
    const status = document.createElement("p");
    status.setAttribute("role", "status");
    const sample = document.createElement("p");
    sample.textContent = "閱讀範例　水岸調查站\n觀景臺已有 12 次目擊。";
    sample.className = "proof";
    section.append(sample);
    const group = new Map<HTMLButtonElement, () => boolean>();
    function sync(saved: boolean) {
      for (const [b, pressed] of group) {
        const on = pressed();
        b.classList.toggle("on", on);
        b.setAttribute("aria-pressed", String(on));
      }
      status.textContent = saved ? "已儲存在這台裝置" : "無法儲存 · 僅本次有效";
    }
    function choice(label: string, when: () => boolean, change: () => void) {
      const b = action(
        label,
        () => {
          change();
          apply();
          sync(persist());
        },
        when(),
      );
      b.setAttribute("aria-pressed", String(when()));
      group.set(b, when);
    }
    for (const [size, label] of [
      [15, "標準字"],
      [17, "大字"],
      [19, "特大字"],
    ] as const)
      choice(
        label,
        () => prefs.font === size,
        () => (prefs.font = size),
      );
    section.append(document.createElement("hr"));
    for (const [k, label] of [
      ["spacious", "寬行距"],
      ["contrast", "高對比與形狀提示"],
      ["reduced", "降低動態"],
      ["captions", "音效字幕"],
    ] as const)
      choice(
        label,
        () => prefs[k],
        () => (prefs[k] = !prefs[k]),
      );
    const help = document.createElement("p");
    help.textContent =
      (system.matches ? "系統已要求降低動態。" : "") +
      "降低動態會取消導覽環繞、拉近和淡入淡出，並停用滑鼠鏡頭慣性。靜音時也能顯示音效字幕。";
    section.append(help, document.createElement("hr"));
    const sound = action(
      "環境音",
      () => {
        try {
          const on = audio.toggle();
          sound.classList.toggle("on", on);
          sound.setAttribute("aria-pressed", String(on));
          status.textContent = on
            ? "已開啟 · 重新載入後請再次點選"
            : "已關閉環境音";
        } catch {
          status.textContent = "此裝置暫時無法播放環境音";
        }
      },
      audio.enabled,
    );
    sound.setAttribute("aria-pressed", String(audio.enabled));
    const mix = document.createElement("label"),
      range = document.createElement("input"),
      amount = document.createElement("span");
    mix.className = "mix";
    range.type = "range";
    range.step = "5";
    range.setAttribute("aria-label", "音效音量");
    const showVolume = () => {
      range.value = String(prefs.volume);
      amount.textContent = prefs.volume + "%";
      range.setAttribute("aria-valuetext", amount.textContent);
    };
    showVolume();
    range.oninput = () => {
      sync(volume(range.valueAsNumber));
      showVolume();
    };
    mix.append("音量", range, amount);
    section.append(mix);
    action("還原閱讀與音量", () => {
      prefs = defaults();
      apply();
      showVolume();
      sync(persist());
    });
    action("返回存檔", back);
    section.append(status);
  }
  return { panel, bind, reduced, volume };
}
