import type { ArcRotateCamera } from "@babylonjs/core";

type Shot = {
  x: number;
  y: number;
  z: number;
  alpha: number;
  beta: number;
  radius: number;
  fov: number;
};
export function readShot(raw: string | null): Shot | undefined {
  if (!raw) return;
  try {
    const s = JSON.parse(raw);
    if (
      !s ||
      ![s.x, s.y, s.z, s.alpha, s.beta, s.radius, s.fov].every(Number.isFinite)
    )
      return;
    if (
      Math.max(Math.abs(s.x), Math.abs(s.z)) > 60 ||
      Math.abs(s.y) > 30 ||
      Math.abs(s.alpha) > 1e5 ||
      s.beta < 0.08 ||
      s.beta > 1.49 ||
      s.radius < 2 ||
      s.radius > 76 ||
      s.fov < 0.2 ||
      s.fov > 3
    )
      return;
    return s;
  } catch {
    return;
  }
}
export function capture(cam: ArcRotateCamera) {
  const {
    alpha,
    beta,
    radius,
    fov,
    target: { x, y, z },
  } = cam;
  return readShot(JSON.stringify({ x, y, z, alpha, beta, radius, fov }));
}

export const slots = ["一", "二", "三"];
const key = (i: number) => "biosphere.camera.1." + i;
export function recall(i: number, cam: ArcRotateCamera, reset: () => void) {
  let s;
  try {
    s = readShot(localStorage.getItem(key(i)));
  } catch {
    return false;
  }
  if (!s) return false;
  reset();
  cam.target.set(s.x, s.y, s.z);
  cam.alpha = s.alpha;
  cam.beta = s.beta;
  cam.radius = s.radius;
  cam.fov = s.fov;
  return true;
}
export function bookmarkPanel(
  p: HTMLElement,
  action: (label: string, fn: () => void) => HTMLButtonElement,
  cam: ArcRotateCamera,
  tracking: boolean,
  go: (i: number) => void,
  back: () => void,
) {
  const text =
    "三個固定機位由這台裝置的各園共用。自由鏡頭取景後記錄位置。數字 1–3 取景，H 全園、T 追蹤、P 暫停、+／− 縮放、WASD 平移。";
  const show = (msg: string) => (p.textContent = msg + "\n" + text);
  show(tracking ? "請先回全園再記錄。" : "自訂鏡頭");
  slots.forEach((id, i) => {
    let raw: string | null;
    try {
      raw = localStorage.getItem(key(i));
    } catch {
      show("瀏覽器無法讀取鏡頭設定。");
      return;
    }
    const shot = readShot(raw);
    const jump = action("機位" + id, () => go(i));
    jump.disabled = !shot;
    const save = action("", () => {
      const s = capture(cam);
      if (!s) return show("超出可記錄範圍，請先回全園。");
      try {
        if (localStorage.getItem(key(i)) !== raw)
          return show("機位已在其他分頁更新，請重開面板。");
        if (raw !== null && !confirm("要覆寫機位" + id + "嗎？")) return;
        const value = JSON.stringify(s);
        localStorage.setItem(key(i), value);
        raw = value;
        jump.disabled = false;
        save.textContent = "更新" + id;
        show("已記錄機位" + id + "，距離 " + s.radius.toFixed(1) + " m。");
      } catch {
        show("儲存失敗，請檢查瀏覽器儲存權限或空間。");
      }
    });
    save.disabled = tracking;
    save.textContent = (raw === null ? "記錄" : shot ? "更新" : "修復") + id;
  });
  action("返回營運", back);
}
