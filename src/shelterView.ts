import type { Mesh } from "@babylonjs/core";
import type { World } from "./world.ts";
import { status,sheltered } from "./shelter.ts";
type Box = (
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) => Mesh;
export function shelterDisplay(p: number, box: Box, dynamic: boolean) {
  const oak = "875b3d",
    cedar = "694630",
    brass = "dfa552",
    pine = "225452",
    stripe = "f1db95";
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      box(cedar, 1.28 * s, 1.48, 1.24 * t, 0.131, 2.93, 0.131);
      box(pine, 1.28 * s, 0.27, 1.24 * t, 0.191, 0.48, 0.191);
      box(brass, 1.28 * s, 0.58, 1.24 * t, 0.155, 0.123, 0.155);
      box(stripe, 1.28 * s, 2.15, 1.24 * t, 0.163, 0.133, 0.16);
      box(cedar, 1.15 * s, 0.29, 0.713 * t, 0.206, 0.535, 0.117);
    }
    for (let i = -1; i <= 1; i++)
      box(
        i ? oak : cedar,
        s * (1.064 + 0.153 * i),
        0.538,
        0,
        0.148,
        0.076,
        1.83,
      );
    for (let i = 0; i < 3; i++)
      box(
        i % 2 ? oak : cedar,
        s * 1.279,
        0.697 + i * 0.147,
        0,
        0.08,
        0.14,
        1.83,
      );
    box(pine, 0, 2.91, 1.293 * s, 2.86, 0.112, 0.205);
    box(brass, 0, 2.847, 1.293 * s, 2.86, 0.036, 0.209);
    for (let i = 0; i < 9; i++)
      box(
        i % 2 ? "3b847a" : pine,
        s * (0.079 + 0.162 * i),
        3.314 - 0.036 * i,
        0,
        0.168,
        0.074,
        2.92,
      ).rotation.z = -s * 0.217;
  }
  box(brass, 0, 3.36, 0, 0.104, 0.094, 2.963);
  box(cedar, 0, 2.55, -1.258, 2.436, 0.658, 0.125);
  const lights = Array.from({ length: 4 }, (_, i) => {
    const m = box(
      "f3ae39",
      (i - 1.5) * 0.295,
      2.165,
      -1.28,
      0.219,
      0.097,
      0.128,
    );
    m.name = "service signal";
    if (dynamic) m.renderingGroupId = 1;
    return m;
  });
  const closed = box("e54a25", 0, 2.165, -1.29, 1.21, 0.11, 0.128);
  closed.name = "service signal";
  if (dynamic) closed.renderingGroupId = 1;
  return (w: World, visible: boolean) => {
    const count = w.guests.filter(
      (g) => g.refuge === p && sheltered(w,g),
    ).length;
    closed.isVisible = visible && !!status(w, p);
    for (const [i, m] of lights.entries())
      m.isVisible = visible && !closed.isVisible && i < count;
  };
}
