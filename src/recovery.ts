import { isCetacean } from "./cetaceans.ts";
import { isPlesiosaur } from "./plesiosaurs.ts";
import { isDigitigrade } from "./foxes.ts";
import { isGrazer } from "./equids.ts";
import { ease } from "./motion.ts";
import { catalog, type World } from "./world.ts";
import { aimHead } from "./feeding.ts";
import type { Skeleton } from "@babylonjs/core";
type Animal = World["animals"][number];

// A presentation window, not another dose or a change to simulation needs.
export const observationTicks = 30;
export function treatment(a: Animal, now: number) {
  const list = a.journal;
  if (!list) return;
  for (let i = list.length - 1; i >= 0; i--) {
    const e = list[i];
    if (now - e.at >= observationTicks) return;
    if (e.kind === "治療" && e.at <= now) return e;
  }
}
export function recovery(a: Animal, now: number) {
  const event = treatment(a, now);
  if (!event && a.health >= 100) return;
  // Preserve the pose at the instant of treatment, then raise the head
  // and resettle. The clock and prior health are already in the save.
  const t = event ? now - event.at : observationTicks;
  const fatigue = (h: number) => ease((100 - h) / 48);
  const weak = event
    ? Math.max(fatigue(a.health), fatigue(event.value) * (1 - ease(t / 14)))
    : fatigue(a.health);
  const pulse = (start: number, peak: number, end: number) =>
    ease((t - start) / (peak - start)) * ease((end - t) / (end - peak));
  const lift = pulse(3, 12, 26),
    side = a.id % 2 ? 1 : -1;
  const scan = side * (pulse(4, 12, 21) - 0.56 * pulse(15, 22, 30));
  const flick = side * (pulse(1, 4, 8) - 0.75 * pulse(5, 8, 12));
  return {
    weak,
    lift,
    scan,
    flick,
    blink: Math.max(0.29 * weak, pulse(1, 2.5, 5)),
  };
}

// Apply only to freshly sampled rotations, before the existing clip blend.
// Leave the root, support limbs and route in simulation space.
export function recoverPose(
  rig: Skeleton,
  a: Animal,
  yaw: number,
  r: NonNullable<ReturnType<typeof recovery>>,
) {
  const { weak, lift, scan, flick } = r;
  const rotate = (bone: string, pitch: number, turn: number) =>
    aimHead(rig, yaw, pitch, turn, bone);
  const domain = catalog[a.species].domain;
  if (isCetacean(a.species)) {
    rotate("head", -.06*weak+.067*lift, .117*scan);
    rotate("lumbar", .096*flick, .052*scan);
    rotate("caudal", -.19*flick, -.07*scan);
  } else if (isPlesiosaur(a.species)) {
    for (let i=0;i<6;i++) rotate("cervical"+i, -.011*weak+.009*lift, .056*scan);
    rotate("head", -.036*weak+.031*lift, .067*flick);
    rotate("caudal", 0, -.105*scan+.096*flick);
  } else if (domain === "水生") {
    // A short travelling wave from the waist towards the caudal fin.
    rotate("head", -0.076 * weak + 0.068 * lift, 0.115 * flick);
    rotate("waist", 0, 0.16 * flick - 0.07 * scan);
    rotate("peduncle", 0, -0.25 * scan);
    rotate("caudal", 0, -0.23 * scan + 0.19 * flick);
  } else if (domain === "飛行") {
    rotate("spine_3", -0.16 * weak + 0.105 * lift, 0.25 * scan);
    rotate("head", -0.19 * weak + 0.13 * lift, 0.57 * scan + 0.12 * flick);
    rotate("tail_1", 0.08 * weak, 0.085 * flick);
  } else if (isDigitigrade(a.species) || isGrazer(a.species)) {
    rotate(
      isDigitigrade(a.species) ? "spine_5" : "spine_6",
      -0.18 * weak + 0.12 * lift,
      0.14 * scan,
    );
    rotate("head", -0.13 * weak + 0.084 * lift, 0.22 * scan);
    for (const [side, sign] of [
      ["l", 1],
      ["r", -1],
    ] as const)
      rotate(
        "ear_1_" + side,
        -0.27 * weak + 0.18 * lift + sign * 0.28 * flick,
        sign * 0.19 * weak + 0.34 * scan,
      );
  } else {
    rotate("head", -0.103 * weak + 0.14 * lift, 0.29 * scan + 0.045 * flick);
    rotate("mandible", -0.064 * lift, 0);
    rotate("tail3", 0, -0.136 * scan);
  }
}
