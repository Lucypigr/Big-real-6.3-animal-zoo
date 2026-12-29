import { Benchmark } from "./benchmark.ts";
import meta from "../package.json";
import type { World } from "./world.ts";
import type { view } from "./view.ts";
import { presets } from "./quality.ts";
type View = Awaited<ReturnType<typeof view>>;
const key = "biosphere.benchmark.last";
const conditions = (v: View, speed: number) => ({
  quality: presets[v.setting].name,
  speed,
  screen: [innerWidth, innerHeight],
  dpr: devicePixelRatio,
  render: [v.engine.getRenderWidth(), v.engine.getRenderHeight()],
});
type Report = ReturnType<typeof conditions> &
  NonNullable<ReturnType<Benchmark["frame"]>> & {
    version: string;
    renderer: string;
    agent: string;
    date: string;
  };
let report: Report | undefined;
try {
  const r = JSON.parse(localStorage.getItem(key) ?? "null");
  if (r && Number.isFinite(r.fps) && Number.isFinite(r.p95) && r.frames > 0)
    report = r;
} catch {}
const badge = document.createElement("span");
badge.hidden = true;
badge.style.cssText =
  "position:fixed;top:36%;right:env(safe-area-inset-right,0px);background:#102a27e0;color:white;padding:4px 8px;pointer-events:none;z-index:20;font-size:13px";
document.body.append(badge);
let message = "";
export let meter: ReturnType<typeof create> | undefined;
export function interrupt(reason: string) {
  if (!meter) return;
  meter = undefined;
  badge.hidden = true;
  message = "本次中止 · " + reason;
}
function create(w: World, v: View, speed: number, seconds: 60 | 900) {
  const setup = conditions(v, speed),
    run = new Benchmark(performance.now(), seconds);
  badge.hidden = false;
  return (
    park: World,
    rate: number,
    now: number,
    sim: number,
    draw: number,
  ) => {
    if (
      w !== park ||
      rate !== speed ||
      presets[v.setting].name !== setup.quality ||
      innerWidth !== setup.screen[0] ||
      innerHeight !== setup.screen[1] ||
      v.engine.getRenderWidth() !== setup.render[0] ||
      v.engine.getRenderHeight() !== setup.render[1]
    )
      return interrupt("園區、速度、畫質或尺寸已變更");
    const label = run.status(now);
    if (badge.textContent !== label) badge.textContent = label;
    const bytes = (
      performance as Performance & { memory?: { usedJSHeapSize: number } }
    ).memory?.usedJSHeapSize;
    const data = run.frame(now, {
      sim,
      draw,
      triangles: v.scene.getActiveIndices() / 3,
      animals: w.animals.length,
      guests: w.guests.length,
      tick: w.time,
      heapMB: bytes ? Math.round(bytes / 1048576) : undefined,
      radius: v.cam.radius,
    });
    if (!data) return;
    report = {
      ...setup,
      ...data,
      version: meta.version,
      date: new Date().toISOString(),
      agent: navigator.userAgent,
      renderer: ("getGlInfo" in v.engine
        ? v.engine.getGlInfo()
        : v.engine.getInfo()
      ).renderer,
    };
    meter = undefined;
    badge.hidden = true;
    message = "量測完成";
    try {
      localStorage.setItem(key, JSON.stringify(report));
    } catch {
      message += " · 空間不足，請在離開前下載";
    }
  };
}
export function measurePanel(
  p: HTMLElement,
  action: (s: string, fn: () => void) => unknown,
  w: World,
  v: View,
  rate: () => number,
  close: () => void,
) {
  for (const duration of [60, 900] as const)
    action(duration === 60 ? "量測 60 秒" : "量測 15 分鐘", () => {
      if (meter) return;
      if (!rate()) {
        message = "請先按繼續";
        return;
      }
      message = "";
      close();
      meter = create(w, v, rate(), duration);
    });
  action("中止量測", () => interrupt("手動取消"));
  const link = action("下載量測 JSON", () => {
    if (!report) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }),
    );
    a.download =
      "biosphere-" + report.version + "-" + report.requestedSeconds + "s.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }) as HTMLButtonElement;
  const update = () => {
    link.disabled = !report;
    const text =
      (meter ? badge.textContent : message) +
      "\n暖機 5 秒，保持前景與相同畫質、速度及尺寸。暫停會中止。只在本機保存最近一次完整結果，含瀏覽器與繪圖資訊。\n" +
      (report
        ? "上次 V" +
          report.version +
          " · " +
          report.quality +
          " · " +
          report.requestedSeconds +
          " 秒 · " +
          report.fps +
          " FPS · P95 " +
          report.p95 +
          " ms\n" +
          report.renderer
        : "尚無完整結果");
    if (p.textContent !== text) p.textContent = text;
  };
  update();
  return update;
}
