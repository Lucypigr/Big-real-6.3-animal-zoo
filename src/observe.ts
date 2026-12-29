import type { ArcRotateCamera, Vector3 } from "@babylonjs/core";
import { catalog, x, z, type World, type Species } from "./world.ts";

type Animal = World["animals"][number];
// Choose once. Never silently exchange a subject for an approaching neighbour.
export function partner(a: Animal, animals: Animal[]) {
  const at = (m: Animal, f: typeof x) =>
    f(m.p) * (1 - m.t) + f(m.path[0] ?? m.p) * m.t;
  let best: Animal | undefined,
    distance = Infinity;
  for (const b of animals) {
    if (b.id === a.id || b.species !== a.species) continue;
    if (a.contact?.peer === b.id) return b;
    const gap = Math.hypot(at(a, x) - at(b, x), at(a, z) - at(b, z));
    if (gap < distance || (gap === distance && best && b.id < best.id)) {
      best = b;
      distance = gap;
    }
  }
  return best;
}

// Bound each animal independently rather than enclosing the empty space
// between the two in a large sphere. Reserve margins for the phone controls.
export function pairCamera(species: Species) {
  const fish = catalog[species].domain === "水生";
  let initial = true,
    lastAspect = 0,
    lastRadius = 0,
    automatic = true;
  return (cam: ArcRotateCamera, p: Vector3, q: Vector3, aspect: number) => {
    const midpoint = p.add(q).scaleInPlace(0.5);
    midpoint.y += fish ? 0 : species === "灣鱷" ? 0.3 : 0.7;
    const span = catalog[species].length;
    const reframe = initial || aspect > 1 !== lastAspect > 1;
    const ease =
      1 - Math.exp(-Math.min(150, cam.getEngine().getDeltaTime()) / 120);
    if (reframe) {
      cam.alpha =
        Math.atan2(q.z - p.z, q.x - p.x) - (aspect > 1 ? Math.PI / 2 : 0);
      if (initial) cam.beta = fish ? 0.39 : 0.6;
      cam.target.copyFrom(midpoint);
    }
    // Keep breathing and small ripples inside the shot; larger movements
    // pan smoothly rather than jumping one body width at a time.
    if (!reframe) {
      const delta = midpoint.subtract(cam.target);
      const d = delta.length();
      if (d > span * 0.024) cam.target.addInPlace(delta.scale(ease));
    }
    if (!initial && Math.abs(lastRadius - cam.radius) > 0.001)
      automatic = false;
    if (reframe) automatic = true;
    if (automatic) {
      const ca = Math.cos(cam.alpha),
        sa = Math.sin(cam.alpha),
        cb = Math.cos(cam.beta),
        sb = Math.sin(cam.beta);
      const tanY = Math.tan(cam.fov / 2) * 0.66,
        tanX = Math.tan(cam.fov / 2) * aspect * (aspect > 1 ? 0.76 : 0.64);
      const r = span * 0.61;
      let required = 0;
      for (const body of [p, q]) {
        const dx = body.x - cam.target.x,
          dz = body.z - cam.target.z,
          dy =
            body.y - cam.target.y + (fish ? 0 : species === "灣鱷" ? 0.3 : 0.7);
        const along = dx * ca + dz * sa;
        const toward = along * sb + dy * cb;
        required = Math.max(
          required,
          toward +
            Math.abs(dx * sa - dz * ca) / tanX +
            r * Math.hypot(1, 1 / tanX),
          toward +
            Math.abs(dy * sb - along * cb) / tanY +
            r * Math.hypot(1, 1 / tanY),
        );
      }
      const desired = Math.min(
        cam.upperRadiusLimit ?? 76,
        Math.max(cam.lowerRadiusLimit ?? 2, required * 1.055),
      );
      if (reframe || aspect !== lastAspect) cam.radius = desired;
      else if (Math.abs(desired - cam.radius) > cam.radius * 0.025)
        cam.radius += (desired - cam.radius) * ease;
    }
    lastRadius = cam.radius;
    lastAspect = aspect;
    initial = false;
  };
}
