import { z as gridZ } from "./board.ts";
import type { World } from "./world.ts";
import { N } from "./world.ts";
import {
  bridgeAt,
  bridgesFrom,
  bridgeY,
  deckX,
  landing,
  type Walkway,
} from "./treetop.ts";
import type { canopyDisplay } from "./canopyView.ts";
type Piece = Parameters<typeof canopyDisplay>[1];
// Anchor this mesh on the first clear grass cell. All beams use the same
// deck curve as the animal so downward deflection stays in phase on reload.
export function treetopDisplay(l: Walkway, make: Piece, dynamic: boolean) {
  const length = 3*(gridZ(l.to)-gridZ(l.from)),
    span = length - 2 * landing,
    n = Math.round(span / 0.213),
    step = span / n;
  const plank = (d: number) => bridgeY(l.from, l.to, d / length);
  const cord = "d9ad61",
    teal = "315654",
    oak = "875b3d",
    dark = "694630";
  for (let i = 0; i < n; i++) {
    const a = landing + i * step,
      b = a + step,
      mid = (a + b) / 2,
      y = plank(mid),
      z = mid - 3;
    const slope = Math.atan2(plank(a) - plank(b), step);
    make(
      i % 2 ? oak : "966944",
      deckX,
      y - 0.039,
      z,
      0.684,
      0.078,
      step - 0.014,
    ).rotation.x = slope;
    for (const s of [-1, 1]) {
      const x = deckX + s * 0.284;
      make(dark, x, y - 0.095, z, 0.068, 0.065, step + 0.006).rotation.x =
        slope;
      if (i % 2 === 0)
        make(cord, x, y + 0.005, z, 0.055, 0.011, 0.039).rotation.x = slope;
    }
  }
  for (const s of [-1, 1]) {
    const x = deckX + s * 0.321,
      stays = span > 4 ? 6 : 4;
    for (let j = 0; j <= stays; j++) {
      const d = landing + (span * j) / stays,
        z = d - 3,
        y = plank(d);
      make(
        j === 0 || j === stays ? teal : dark,
        x,
        y + 0.155,
        z,
        0.058,
        0.576,
        0.058,
        true,
      );
      for (const h of [-0.04, 0.353])
        make(cord, x, y + h, z, 0.077, 0.058, 0.077, true);
    }
    const count = stays * 4;
    for (let i = 0; i < count; i++) {
      const d = landing + (span * i) / count,
        f = d + span / count;
      const height = (u: number) =>
        plank(landing + (span * u) / count) +
        0.38 -
        0.044 * Math.sin((Math.PI * (u % 4)) / 4);
      const a = height(i),
        b = height(i + 1);
      make(
        cord,
        x,
        (a + b) / 2,
        (d + f) / 2 - 3,
        0.034,
        0.034,
        Math.hypot(f - d, b - a) + 0.009,
      ).rotation.x = Math.atan2(a - b, f - d);
    }
  }
  const stop = make(
    "eb7a35",
    deckX,
    plank(length / 2) + 0.26,
    length / 2 - 3,
    0.706,
    0.115,
    0.07,
  );
  stop.name = "service signal";
  if (dynamic) stop.renderingGroupId = 1;
  return (w: World, visible: boolean) => {
    stop.isVisible =
      visible &&
      !!bridgeAt(w, l.from, l.to) &&
      !bridgesFrom(w, l.from).includes(l.to);
  };
}
