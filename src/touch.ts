import type { ArcRotateCamera } from "@babylonjs/core";

// Explicit screen-space handling makes rotation independent of frame rate.
// Once a gesture has multiple contacts, no release can place a building.
export function bindTouch(
  canvas: HTMLCanvasElement,
  cam: ArcRotateCamera,
  tap: (x: number, y: number) => void,
  following: () => boolean,
) {
  // A map tap can open a panel under the released finger. Suppress the
  // browser's subsequent synthetic click on that newly exposed control.
  // Pointer events already handle map taps, drags and multi-touch gestures.
  canvas.addEventListener(
    "touchend",
    (e) => {
      if (e.cancelable) e.preventDefault();
    },
    { passive: false },
  );
  const contacts = new Map<number, PointerEvent>();
  let start: PointerEvent | undefined;
  const reset = () => {
    contacts.clear();
    start = undefined;
  };
  window.addEventListener("blur", reset);
  document.addEventListener("visibilitychange", reset);
  function handle(e: PointerEvent) {
    if (e.pointerType !== "touch") return;
    e.stopImmediatePropagation();
    if (e.type === "pointerdown") {
      canvas.setPointerCapture(e.pointerId);
      contacts.set(e.pointerId, e);
      start = contacts.size === 1 ? e : undefined;
      return;
    }
    const prev = contacts.get(e.pointerId);
    if (!prev) return;
    const distance = (p: PointerEvent, q: PointerEvent) =>
      Math.hypot(p.clientX - q.clientX, p.clientY - q.clientY);
    if (start && distance(start, e) >= 7) start = undefined;
    if (e.type !== "pointermove") {
      contacts.delete(e.pointerId);
      if (e.type === "pointerup" && start) {
        const rect = canvas.getBoundingClientRect();
        tap(e.clientX - rect.left, e.clientY - rect.top);
      }
      start = undefined;
      return;
    }
    contacts.set(e.pointerId, e);
    const dx = e.clientX - prev.clientX,
      dy = e.clientY - prev.clientY;
    if (contacts.size === 1) {
      if (!start) {
        cam.alpha -= (dx * Math.PI) / canvas.clientWidth;
        cam.beta = Math.min(
          cam.upperBetaLimit ?? 1.49,
          Math.max(
            0.08,
            cam.beta - ((dy * Math.PI) / canvas.clientHeight) * 0.55,
          ),
        );
      }
    } else if (contacts.size === 2) {
      const other = [...contacts.values()].find((p) => p !== e)!;
      const before = Math.max(24, distance(prev, other)),
        after = Math.max(24, distance(e, other));
      cam.radius = Math.max(
        cam.lowerRadiusLimit ?? 2,
        Math.min(cam.upperRadiusLimit??76, (cam.radius * before) / after),
      );
      if (!following()) {
        const k = (cam.radius * Math.tan(cam.fov / 2)) / canvas.clientHeight;
        cam.target.x +=
          k * (dx * Math.sin(cam.alpha) - dy * Math.cos(cam.alpha));
        cam.target.z -=
          k * (dx * Math.cos(cam.alpha) + dy * Math.sin(cam.alpha));
      }
    }
  }
  for (const event of [
    "pointerdown",
    "pointermove",
    "pointerup",
    "pointercancel",
    "lostpointercapture",
  ] as const)
    canvas.addEventListener(event, handle, true);
}
