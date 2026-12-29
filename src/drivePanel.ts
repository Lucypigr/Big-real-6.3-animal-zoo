import { stationAt, stopName } from "./multistop.ts";
import type { World } from "./world.ts";
import type { view } from "./view.ts";
import {
  drive,
  lineOf,
  moving,
  parked,
  demand,
  type Vehicle,
  type Command,
} from "./drive.ts";
import { operate, serviceLimit } from "./transport.ts";
import { switchCable, wearLimit } from "./cable.ts";
import { weatherHold } from "./hazards.ts";
import { evacuating } from "./safety.ts";
type View = Awaited<ReturnType<typeof view>>;
export function drivePanel(
  w: World,
  id: Vehicle,
  v: View,
  reduced: boolean,
  p: HTMLElement,
  button: (label: string, tap: () => void) => HTMLButtonElement,
  back: () => void,
  note: (s: string) => void,
  changed: () => void,
) {
  const line = lineOf(w, id)!;
  const bus = id === "接駁";
  const old = {
    target: v.cam.target.clone(),
    radius: v.cam.radius,
    alpha: v.cam.alpha,
    beta: v.cam.beta,
    focus: v.following,
    peer: v.companion,
    close: v.close,
  };
  let current = bus ? -3 : -5,
    outside = reduced,
    windowMode: 0 | 1 | -1 = 0;
  p.id = "drive";
  p.setAttribute("role", "status");
  const pressed = (el: HTMLButtonElement, on: boolean) => {
    el.classList.toggle("on", on);
    el.setAttribute("aria-pressed", String(on));
  };
  function change(msg: string) {
    if (msg) return note(msg);
    changed();
    update();
    note(
      line.driver
        ? "手動保留至交還自動或停駛"
        : moving(line) || parked(line)
          ? "自動調度 · 依候車需求發車"
          : line.mode === "折返"
            ? "安全折返 · 本班免收費"
            : "已停駛 · 請於調度頁檢修",
    );
  }
  const command = (op: Command) => change(drive(w, id, op));
  const take = button("", () => command(line.driver ? "自動" : "手動"));
  const depart = button("本班放行", () => command("放行"));
  const slow = button("半速", () => command("慢行"));
  const fast = button("常速", () => command("標準"));
  function camera(mode: 0 | 1 | -1, fixed = false) {
    outside = fixed;
    windowMode = mode;
    v.focus(fixed ? 0 : current);
    if (mode) v.board(mode);
    update();
  }
  p.parentElement!.append(document.createElement("div"));
  const a = button("望 A", () => camera(-1));
  const b = button("望 B", () => camera(1));
  const chase = button("車外", () => camera(0));
  const fixed = button("定鏡", () => camera(0, true));
  p.parentElement!.append(document.createElement("div"));
  if (!bus)
    button("換艙", () => {
      current = current === -5 ? -6 : -5;
      camera(windowMode, outside);
    });
  const halt = button("", () => change(bus ? operate(w) : switchCable(w)));
  button("回調度", back);
  function update() {
    const active = moving(line) || parked(line);
    const waiting = demand(line);
    const cab =
      "riders" in line
        ? line.riders[current === -5 ? line.side : 1 - line.side]
        : line.onboard;
    const issue = evacuating(w) ? "撤離" : weatherHold(w) ? "強風" : "";
    const label = bus ? "接駁" : current === -5 ? "青艙" : "紅艙";
    const mode =
      parked(line) && line.driver && waiting
        ? line.driver.permit
          ? "已放行"
          : "待放行"
        : line.mode;
    const station =
      "side" in line
        ? current === -5
          ? line.side
          : 1 - line.side
        : line.at === 0
          ? 0
          : 1;
    const direction = "side" in line ? station === 0 : line.direction === 1;
    const marker =
      "track" in line && line.stops
        ? stationAt(line)
        : moving(line)
          ? direction
            ? "→B"
            : "→A"
          : line.mode === "折返"
            ? station
              ? "→B"
              : "→A"
            : parked(line)
              ? station
                ? " B"
                : " A"
              : "";
    const text =
      label +
      marker +
      " · " +
      (issue ? issue + " " : "") +
      mode +
      " · " +
      cab.length +
      " 人\n" +
      line.queue
        .map((q, i) => stopName(i, line.queue.length) + " 等 " + q.length)
        .join(" · ") +
      " · 耗損 " +
      line.wear +
      "/" +
      (bus ? serviceLimit : wearLimit);
    if (p.textContent !== text) p.textContent = text;
    const labelTake = line.driver ? "交還自動" : "手動接管";
    if (take.textContent !== labelTake) take.textContent = labelTake;
    take.disabled = !active || !!issue;
    pressed(take, !!line.driver);
    depart.disabled =
      !line.driver ||
      !parked(line) ||
      !waiting ||
      !!line.driver.permit ||
      !!issue;
    slow.disabled = fast.disabled = !line.driver || !!issue;
    pressed(slow, !!line.driver?.slow);
    pressed(fast, !line.driver?.slow);
    pressed(fixed, outside);
    pressed(chase, !outside && !windowMode);
    pressed(a, windowMode === -1);
    pressed(b, windowMode === 1);
    const labelHalt = active ? "安全停駛" : "啟動";
    if (halt.textContent !== labelHalt) halt.textContent = labelHalt;
    halt.disabled = !!issue || line.mode === "折返" || line.mode === "待修";
  }
  camera(0, reduced);
  note(reduced ? "降低動態 · 預設定鏡" : "車窗固定朝站名方向，可隨時切換");
  return {
    update,
    leave() {
      if (v.following !== (outside ? 0 : current)) return;
      v.focus(old.focus, old.peer, old.close);
      v.cam.target.copyFrom(old.target);
      v.cam.radius = old.radius;
      v.cam.alpha = old.alpha;
      v.cam.beta = old.beta;
    },
  };
}
