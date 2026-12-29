import {isSauropod} from "./sauropods.ts";
import { isCetacean } from "./cetaceans.ts";
import { isPlesiosaur } from "./plesiosaurs.ts";
import { isDenMammal } from "./foxes.ts";
import { isGrazer } from "./equids.ts";
import type { Skeleton } from "@babylonjs/core";
import { angleDelta, ease } from "./motion.ts";
import { aimHead } from "./feeding.ts";
import { catalog, type Species } from "./world.ts";

// Fast recoil followed by a slower look at the site. Limit the turn
// behind the shoulders, where the shortest angular path changes sign.
export function vigilance(
  species: Species,
  id: number,
  age: number,
  young: number,
  bearing: number,
) {
  const domain = catalog[species].domain,
    bird = domain === "飛行",
    fish = domain === "水生",
    horse = isGrazer(species);
  const t = age * (1 + young * 0.13);
  const pulse = (start: number, peak: number, end: number) =>
    ease((t - start) / (peak - start)) * ease((end - t) / (end - peak));
  const side = Math.tanh(4 * Math.sin(bearing) + (id % 2 ? 0.18 : -0.18));
  const angle = angleDelta(0, bearing);
  const recoil = pulse(0, fish ? 1.6 : 2.4, fish ? 5 : 7);
  const cap = bird ? 1.04 : horse ? 0.54 : fish ? 0.17 : 0.35;
  const look = pulse(1.4, bird ? 5.5 : 8, 29);
  const turn =
    cap *
    Math.tanh(angle / cap) *
    ease((Math.PI - Math.abs(angle)) / 0.68) *
    look;
  const flick =
    side *
    (recoil - 0.71 * pulse(2, 5.3, 10) + 0.32 * pulse(6, 10, 15)) *
    (1 + young * 0.16);
  return { recoil, look, turn, flick, blink: pulse(0, 1.2, 3.3) };
}
export function alertPose(
  rig: Skeleton,
  species: Species,
  yaw: number,
  r: ReturnType<typeof vigilance>,
) {
  const { recoil, look, turn, flick } = r;
  const rotate = (joint: string, pitch: number, side: number) =>
    aimHead(rig, yaw, pitch, side, joint);
  const domain = catalog[species].domain;
  if (isCetacean(species)) {
    rotate("head", -.09*recoil, turn);
    rotate("lumbar", .11*flick, .12*turn);
    rotate("peduncle", -.19*flick, -.23*turn);
    rotate("fan", -.24*flick, 0);
  } else if (isPlesiosaur(species)) {
    for (let i=0;i<6;i++) rotate("cervical"+i, -.016*recoil, .102*turn);
    rotate("head", -.037*recoil, .34*turn-.066*flick);
    rotate("caudal", 0, -.2*flick);
  } else if (domain === "水生") {
    rotate("head", -0.11 * recoil, -0.17 * flick + turn);
    rotate("waist", 0, 0.24 * flick);
    rotate("peduncle", 0, 0.31 * flick - 0.8 * turn);
    rotate("caudal", 0, -0.41 * flick);
    rotate("fan", 0, -0.29 * flick);
  } else if (domain === "飛行") {
    rotate("spine_3", -0.19 * recoil + 0.11 * look, 0.35 * turn);
    rotate("head", -0.16 * recoil + 0.095 * look, 0.65 * turn - 0.13 * flick);
    rotate("tail_1", 0.18 * recoil, 0.12 * flick);
  } else if (isSauropod(species)) {
    for(let i=0;i<12;i++)rotate("neck_"+i,.012*recoil,.054*turn);
    rotate("head",.064*recoil-.035*look,.352*turn);
    rotate("tail_1",.024*recoil,.115*flick);
  } else if (isDenMammal(species) || isGrazer(species)) {
    rotate(
      isDenMammal(species) ? "spine_5" : "spine_6",
      0.17 * recoil + 0.1 * look,
      0.43 * turn,
    );
    rotate("head", 0.07 * recoil - 0.035 * look, 0.57 * turn);
    for (const sign of [-1, 1])
      rotate(
        sign > 0 ? "ear_1_l" : "ear_1_r",
        -0.48 * recoil + 0.26 * look,
        0.7 * turn + sign * 0.32 * recoil,
      );
    rotate("tail_1", 0.05 * recoil, 0.23 * flick);
  } else {
    rotate("head", 0.18 * recoil + 0.095 * look, turn - 0.1 * flick);
    rotate("mandible", -0.11 * recoil, 0);
    rotate("tail2", 0, 0.13 * flick);
    rotate("tail3", 0, -0.24 * flick);
  }
}
