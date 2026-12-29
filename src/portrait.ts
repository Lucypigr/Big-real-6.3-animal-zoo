import { Vector3 as V, type Skeleton } from "@babylonjs/core";
import { catalog, type Species } from "./world.ts";

// Coordinates follow the bind surfaces in tools/{raptor,koi,river}.py.
// The orbit target sits between the eyes, slightly toward the muzzle.
export function portrait(species: Species) {
  const model = catalog[species];
  if ("span" in model) {
    const unit = model.span / 3.5;
    return {
      point: new V(0.815, 0.55, 0).scaleInPlace(unit),
      distance: 1.47 * unit,
      beta: 1.38,
    };
  }
  if (model.domain === "水生") {
    const unit = species === "錦鯉" ? 1 : model.length / 0.789;
    return {
      point: new V(0.242, 0.002, 0).scaleInPlace(unit),
      distance: 0.58 * unit,
      beta: 1.03,
    };
  }
  return species === "灣鱷"
    ? { point: new V(1.116, 0.37, 0), distance: 1.96, beta: 1.33 }
    : { point: new V(1.1, 0.48, 0), distance: 1.83, beta: 1.31 };
}
export function headAnchor(rig: Skeleton, species: Species) {
  const head = rig.bones.find((b) => b.name === "head")!;
  const local = V.TransformCoordinates(
    portrait(species).point,
    head.getAbsoluteInverseBindMatrix(),
  );
  const node = head.getTransformNode()!;
  return (target: V) =>
    V.TransformCoordinatesToRef(local, node.computeWorldMatrix(true), target);
}
// Keep the same camera position at narrow aspect ratios, to avoid
// crossing the far bank. Widen the lens to fit the phone's short axis.
export function portraitFov(aspect: number) {
  return 2 * Math.atan(0.31 / Math.max(0.43, Math.min(1, aspect)));
}

// In portrait orientation the wing span is only fully visible head-on.
// Bound the horizontal silhouette with a padded ellipse around the chest.
// Keep the landscape vertical clearance throughout the wing beat.
export function flightRadius(
  span: number,
  shortAxis: number,
  fov: number,
  azimuth: number,
) {
  const along = Math.cos(azimuth);
  const horizontal = Math.sqrt(
    0.47 ** 2 + (0.68 ** 2 - 0.47 ** 2) * along * along,
  );
  return (span * Math.max(0.89, horizontal / shortAxis)) / Math.sin(fov / 2);
}
