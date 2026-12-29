import { watching } from "./observation.ts";
import { Vector3 as V, type ArcRotateCamera } from "@babylonjs/core";
import { catalog, visibleAnimals, type World } from "./world.ts";

// Keep the observer at the same 1.8 m datum used in clearSight.
// Radius changes become lens zoom. Dragging disengages the tracking head.
export function deckScope(
  cam: ArcRotateCamera,
  tile: number,
  base: V,
  initial: V,
) {
  const eye = base.add(new V(0, 1.8, 0));
  let alpha = cam.alpha,
    beta = cam.beta,
    range = cam.radius,
    zoom = 1;
  let automatic = true,
    id = 0;
  const mark = initial.clone();
  let frameWidth = 0;
  let fit = true;
  let portrait = false;
  function select(w: World, next = false) {
    const available = visibleAnimals(w, tile);
    const current = available.findIndex((a) => a.id === id);
    const index =
      next && automatic && current >= 0
        ? (current + 1) % available.length
        : Math.max(0, current);
    const animal =
      current < 0
        ? (watching(w, tile, available)?.animal ?? available[index])
        : available[index];
    id = animal?.id ?? 0;
    const profile = animal ? catalog[animal.species] : undefined;
    frameWidth = profile
      ? "span" in profile
        ? Number(profile.span) * 1.65
        : profile.length * 1.65
      : 0;
    fit = true;
    automatic = true;
    cam.inertialAlphaOffset =
      cam.inertialBetaOffset =
      cam.inertialRadiusOffset =
        0;
    alpha = cam.alpha;
    beta = cam.beta;
  }
  function update() {
    if (
      Math.abs(cam.alpha - alpha) > 0.00001 ||
      Math.abs(cam.beta - beta) > 0.00001
    )
      automatic = false;
    const aspect = cam.getEngine().getAspectRatio(cam);
    if (portrait !== Boolean(aspect < 1)) fit = automatic;
    portrait = aspect < 1;
    if (range > 0 && Math.abs(range - cam.radius) > 0.0001) {
      fit = false;
      zoom = Math.max(
        0.42,
        Math.min(5, (zoom * range) / Math.max(0.05, cam.radius)),
      );
    }
    const diff = eye.subtract(mark);
    range = Math.max(0.25, diff.length());
    if (fit && automatic) {
      // Choose a lens once on entry/rotation. Never chase the subject's size while it moves.
      const fov = frameWidth
        ? 2 *
          Math.atan(
            frameWidth / (2 * range * Math.max(0.42, Math.min(1, aspect))),
          )
        : 0.78;
      zoom = 0.78 / Math.max(0.2, Math.min(1.16, fov));
      fit = false;
    }
    if (automatic) {
      cam.alpha = Math.atan2(diff.z, diff.x);
      cam.beta = Math.min(2.74, Math.max(0.13, Math.acos(diff.y / range)));
    }
    alpha = cam.alpha;
    beta = cam.beta;
    cam.radius = range;
    cam.fov = Math.max(0.095, Math.min(1.25, 0.78 / zoom));
    cam.target.copyFromFloats(
      eye.x - range * Math.cos(alpha) * Math.sin(beta),
      eye.y - range * Math.cos(beta),
      eye.z - range * Math.sin(alpha) * Math.sin(beta),
    );
  }
  return {
    tile,
    eye,
    mark,
    select,
    update,
    get id() {
      return id;
    },
    get automatic() {
      return automatic;
    },
    sync(w: World) {
      if (!automatic) return;
      const visible = visibleAnimals(w, tile);
      if (id ? !visible.some((a) => a.id === id) : visible.length > 0)
        select(w);
    },
  };
}
