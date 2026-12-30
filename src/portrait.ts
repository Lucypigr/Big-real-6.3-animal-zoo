import { crocodilian } from "./fauna.ts";
import { isDromaeosaur } from "./dromaeosaurs.ts";
import { isHadrosaur } from "./hadrosaurs.ts";
import { isAnkylosaur } from "./ankylosaurs.ts";
import { isStegosaur } from "./stegosaurs.ts";
import { isCeratopsian } from "./ceratopsians.ts";
import { isTerrapin } from "./terrapins.ts";
import { isAirBreather, pelagic } from "./ichthyosaurs.ts";
import { isSkate } from "./skates.ts";
import { isCatshark } from "./catsharks.ts";
import { isDenMammal } from "./foxes.ts";
import { cranial, isPermian } from "./permian.ts";
import { isPrimate } from "./primates.ts";
import { isSauropod, sauropodModels } from "./sauropods.ts";
import { isElephant } from "./elephants.ts";
import { isGrazer } from "./equids.ts";
import { Vector3 as V, type Skeleton } from "@babylonjs/core";
import { angleDelta } from "./motion.ts";
import { catalog, type Species } from "./world.ts";

// Coordinates follow the bind surfaces in tools/{raptor,koi,river}.py.
// The orbit target sits between the eyes, slightly toward the muzzle.
export function portrait(species: Species) {
  const model = catalog[species];
  if (isTerrapin(species)) return {point:new V(.462,.222,0).scaleInPlace(model.length),distance:.672*model.length,beta:1.25};
  if (isHadrosaur(species)) return {point:new V(.387,.225,0).scaleInPlace(model.length),distance:.445*model.length,beta:1.35};
  if (isAnkylosaur(species)) return {point:new V(.397,.224,0).scaleInPlace(model.length),distance:.463*model.length,beta:1.33};
  if (isStegosaur(species)) return {point:new V(.398,.226,0).scaleInPlace(model.length),distance:.477*model.length,beta:1.32};
  if (isCeratopsian(species)) return {point:new V(.345,.272,0).scaleInPlace(model.length),distance:.602*model.length,beta:1.3};
  if (isDromaeosaur(species)) return {point:new V(.338,.362,0).scaleInPlace(model.length),distance:.434*model.length,beta:1.3};
  if (isDenMammal(species))
    return { point: new V(1.22, 1.345, 0), distance: 1.56, beta: 1.36 };
  if (isPrimate(species)) return {point:new V(.297,.324,0),distance:.388,beta:1.33};
  if (isSauropod(species)) return {point:new V(4.321,2.371+sauropodModels[species].neck,0),distance:1.691,beta:1.354};
  if (isElephant(species)) return {point:new V(2.29,2.513,0),distance:3.059,beta:1.41};
  if (isGrazer(species))
    return { point: new V(1.238, 1.546, 0), distance: 1.61, beta: 1.36 };
  if ("span" in model) {
    const unit = model.span / 3.5;
    return {
      point: new V(0.815, 0.55, 0).scaleInPlace(unit),
      distance: 1.47 * unit,
      beta: 1.38,
    };
  }
  if (isAirBreather(species))
    return {
      point: new V(0.463 - pelagic[species].eye, 0.019, 0).scaleInPlace(
        model.length,
      ),
      distance: 0.646 * model.length,
      beta: 1.035,
    };
  if (isSkate(species)) return {point:new V(.348,.02,0).scaleInPlace(model.length),distance:.647*model.length,beta:.71};
  if (isCatshark(species))
    return {
      point: new V(0.345, 0.009, 0).scaleInPlace(model.length),
      distance: 0.653 * model.length,
      beta: 1.03,
    };
  if (model.domain === "水生") {
    const unit = species === "錦鯉" ? 1 : model.length / 0.789;
    return {
      point: ("cranium" in model
        ? new V(model.cranium.eye - 0.019, model.cranium.height * 0.55, 0)
        : new V(0.242, 0.002, 0)
      ).scaleInPlace(unit),
      distance: 0.58 * unit,
      beta: 1.03,
    };
  }
  if (isPermian(species))
    return {
      point: new V(...cranial(species, 1.1, 0.48, 0)),
      distance: 1.75,
      beta: 1.31,
    };
  return crocodilian(species)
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

// Widening the screen leaves room on both sides, but never above or
// below the animal. Blend into the closer view only in landscape.
function wideBlend(aspect: number) {
  const t = Math.max(0, Math.min(1, (aspect - 1) / 0.66));
  return t * t * (3 - 2 * t);
}
export function trackingRadius(
  species: Species,
  size: number,
  aspect: number,
  fov: number,
  beta: number,
) {
  const m = catalog[species],
    length = m.length;
  const bird = m.domain === "飛行",
    fish = m.domain === "水生";
  const base = isTerrapin(species) ? length*2.34 : fish ? 1.32 : bird ? 2.1 + length : 5.3;
  const narrow = Math.max(
    base * Math.sqrt(size),
    (length * size * 0.6) / (Math.min(1, aspect) * Math.sin(fov / 2)),
  );
  if (aspect <= 1) return narrow;
  // When looking down the body axis, the screen height must also fit
  // its projected length. Avoid zooming back and forth during turns.
  const minimum = isPrimate(species) ? 2.143 : isSauropod(species) ? length*1.432*Math.sqrt(size) : isHadrosaur(species) ? length*1.34*Math.sqrt(size) : isAnkylosaur(species) ? length*1.18*Math.sqrt(size) : isDromaeosaur(species) ? length*1.38 : isStegosaur(species) ? Math.min(5.1,length*1.335) : isCeratopsian(species) ? length*1.48 : isTerrapin(species) ? length*1.82 : fish ? 1.04 : bird ? length * 1.92 : 4.36;
  const extent = Math.max(1 / aspect, Math.cos(beta));
  const wide = Math.max(
    minimum * Math.sqrt(size),
    (length * size * 0.6 * extent) / Math.sin(fov / 2),
  );
  return narrow + (wide - narrow) * wideBlend(aspect);
}

// In portrait orientation the wing span is only fully visible head-on.
// Bound the horizontal silhouette with a padded ellipse around the chest.
// Keep the landscape vertical clearance throughout the wing beat.
export function flightRadius(
  span: number,
  aspect: number,
  fov: number,
  azimuth: number,
  beta = 1.24,
) {
  const along = Math.cos(azimuth);
  const horizontal = Math.sqrt(
    0.47 ** 2 + (0.68 ** 2 - 0.47 ** 2) * along * along,
  );
  const vertical = 0.89 - 0.22 * wideBlend(aspect) * Math.sin(beta);
  return (span * Math.max(vertical, horizontal / aspect)) / Math.sin(fov / 2);
}

// The membrane wing reel has a shallower vertical stroke than the raptor
// reel. Keep the original margins for portrait, top views and side panels.
export function membraneFit(
  body: number, spread: number, span: number,
  aspect: number, fov: number, beta: number, lower: number,
) {
  const tilt = Math.max(0, Math.min(1, (Math.sin(beta) - .58) / .32));
  const blend = wideBlend(aspect) * tilt * tilt * (3 - 2 * tilt);
  const sine = Math.sin(fov / 2);
  const minimum = Math.max(lower, span * .62 / (aspect * sine),
    span * (.48 + .18 * Math.cos(beta)) / sine);
  const tighten = (radius: number) =>
    radius - blend * Math.max(0, Math.min(radius * .31, radius - minimum));
  return { body: tighten(body), spread: tighten(spread) };
}

// During a stationary feeding/drinking bout keep the same cheek in view.
// A horizontal swipe or mouse orbit takes ownership until the next portrait.
// Integrate on the presentation clock so paused and duplicate frames stay still.
export function contactOrbit(alpha: number, time: number) {
  let side = 0;
  let manual = false;
  return (current: number, yaw: number, now: number, serving: boolean) => {
    if (Math.abs(angleDelta(alpha, current)) > 1e-5) manual = true;
    const elapsed = Math.max(0, Math.min(10, now - time));
    time = now;
    if (!serving) side = 0;
    if (manual || !serving) return current;
    const face = Math.PI - yaw;
    if (!side) side = angleDelta(face, current) < 0 ? -1 : 1;
    const delta = angleDelta(current, face + side * 1.27);
    const limit = elapsed * 0.135;
    const shift = delta * (1 - Math.exp(-elapsed * 0.45));
    alpha = current + Math.max(-limit, Math.min(limit, shift));
    return alpha;
  };
}
