import { isFox } from "./foxes.ts";
import { isTerrapin } from "./terrapins.ts";
import type { ArcRotateCamera, Vector3 } from "@babylonjs/core";
import {
  catalog,
  pondAccess,
  x,
  z,
  type World,
  type Species,
} from "./world.ts";

type Animal = World["animals"][number];
// Fix membership on entry so passing neighbours cannot steal focus.
export function waterAlert(a: Animal) {
  return a.health < 100 ? "傷" : a.hunger > 75 ? "餓" : "";
}
export function shoal(w: World, a: Animal, inspect = false) {
  if (catalog[a.species].domain !== "水生") return [];
  const { cells } = pondAccess(w, a.p);
  const distance = (b: Animal) =>
    (x(b.p) - x(a.p)) ** 2 + (z(b.p) - z(a.p)) ** 2;
  return w.animals
    .filter((b) => cells.has(b.p) && (inspect ? catalog[b.species].domain === "水生" : b.species === a.species))
    .sort((b, c) => {
      if (inspect) {
        const rank = (m: Animal) => m.id === a.id ? 0 : m.health < 100 ? 1 : m.hunger > 75 ? 2 : 3;
        const order = rank(b) - rank(c);
        if (order) return order;
      }
      return distance(b) - distance(c) || b.id - c.id;
    })
    .slice(0, 6)
    .map((b) => b.id);
}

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
export function pairCamera(species: Species, perched = false, motherFirst = false) {
  const fox = isFox(species);
  const fish = catalog[species].domain === "水生";
  let initial = true,
    lastAspect = 0,
    lastRadius = 0,
    automatic = true;
  return (
    cam: ArcRotateCamera,
    p: Vector3,
    q: Vector3,
    aspect: number,
    extra: Vector3[] = [],
    greetingYaw?: number,
  ) => {
    const bodies = [p, q, ...extra];
    const midpoint = p.add(q);
    for (const body of extra) midpoint.addInPlace(body);
    midpoint.scaleInPlace(1 / bodies.length);
    midpoint.y += fish ? 0 : isTerrapin(species) ? catalog[species].length*.16 : species === "灣鱷" ? 0.3 : fox ? catalog[species].length*.19 : 0.7;
    const span = catalog[species].length;
    const reframe = initial || aspect > 1 !== lastAspect > 1;
    const ease =
      1 - Math.exp(-Math.min(150, cam.getEngine().getDeltaTime()) / 120);
    if (reframe) {
      // Put the longest chord on the long axis of the screen. Only orient
      // on entry/rotation so gestures stay under the player's control.
      let left = p,
        right = q,
        diameter = 0;
      for (const a of bodies)
        for (const b of bodies) {
          const d = (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
          if (d > diameter) {
            diameter = d;
            left = a;
            right = b;
          }
        }
      cam.alpha =
        Math.atan2(right.z - left.z, right.x - left.x) -
        (aspect > 1 ? Math.PI / 2 : 0);
      if (initial) cam.beta = fish ? 0.39 : fox && perched ? 1.02 : 0.6;
      if (initial && fox && perched) {
        // Keep the kit on the near side of the dam from either journal.
        cam.alpha += (motherFirst ? Math.PI : 0) + (aspect > 1 ? -.74 : Math.PI-.34);
      }
      // On the first landscape view of a perched greeting choose the
      // broadside that shows the focal bird's face, not the back of its head.
      if (
        initial &&
        perched &&
        aspect > 1 &&
        greetingYaw !== undefined &&
        catalog[species].domain === "飛行"
      ) {
        if (Math.cos(cam.alpha + greetingYaw) > 0) cam.alpha += Math.PI;
        cam.beta = 1.12;
      }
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
      const smallSchool=fish && extra.length>0 && span<=1;
      const tanY = Math.tan(cam.fov / 2) * (smallSchool?(aspect>1?.71:.78):.66),
        tanX = Math.tan(cam.fov / 2) * aspect * (smallSchool ? (aspect > 1 ? .78 : .69) : (aspect > 1 ? 0.76 : 0.64));
      const r = span * 0.61;
      let required = 0;
      for (const body of bodies) {
        const dx = body.x - cam.target.x,
          dz = body.z - cam.target.z,
          dy =
            body.y - cam.target.y + (fish ? 0 : isTerrapin(species) ? catalog[species].length*.16 : species === "灣鱷" ? 0.3 : fox ? catalog[species].length*.19 : 0.7);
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
        cam.radius +=
          (desired - cam.radius) *
          (extra.length && desired > cam.radius ? 1 : ease);
    }
    lastRadius = cam.radius;
    lastAspect = aspect;
    initial = false;
  };
}
