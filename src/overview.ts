import { width as sideOf } from "./board.ts";
import { center, pitch, step } from "./terrain.ts";
import { x, z, type World } from "./world.ts";

// North-up framing for multi-deck parks. Project the occupied lots at ground
// and roof height, leaving room for the phone HUD and bottom controls.
export function overview(w: World, aspect: number, beta: number, fov: number) {
  let left = Infinity,
    right = -Infinity,
    front = Infinity,
    back = -Infinity,
    decks = 0;
  const points = [];
  for (const [p, c] of w.land.entries()) {
    if (c.type === "草地") continue;
    if (c.type === "觀景臺") decks++;
    const cx = center(x(p)),
      cz = center(z(p));
    left = Math.min(left, cx);
    right = Math.max(right, cx);
    front = Math.min(front, cz);
    back = Math.max(back, cz);
    const roof =
      c.type === "禮品店" || c.type === "茶屋" || c.type === "觀景臺" || c.type === "入口" ? 3.6 : 1.5;
    for (const dz of [-pitch / 2, pitch / 2])
      for (const h of [0, roof])
        points.push({ x: cx, z: cz + dz, y: c.h * step + h });
  }
  if(sideOf(w)>15){const n=sideOf(w),t=(n-15)*1.5;return {tx:t,tz:t,radius:Math.min(550,n*3*(.5+.62/Math.min(1,aspect)/Math.tan(fov/2))),fov}}
  if (decks < 2) return;
  const tx = (left + right) / 2,
    tz = (front + back) / 2 - (back - front) * 0.085;
  const cos = Math.cos(beta),
    sin = Math.sin(beta);
  const tan = Math.tan(fov / 2);
  let radius = 34,
    wide = tan;
  for (const p of points) {
    const depth = p.y * cos - (p.z - tz) * sin;
    const offset = Math.max(
      (Math.abs(p.x - tx) + pitch / 2) / (aspect * 0.82),
      Math.abs((p.z - tz) * cos + p.y * sin) / 0.71,
    );
    radius = Math.max(radius, depth + offset / tan);
    wide = Math.max(wide, offset / (76 - depth));
  }
  return { tx, tz, radius: Math.min(76, radius), fov: 2 * Math.atan(wide) };
}
