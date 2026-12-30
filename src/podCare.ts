import { isCetacean } from "./cetaceans.ts";
import { recognitionTicks } from "./encounters.ts";
import { visibleGrowth } from "./growth.ts";
import { angleDelta, ease } from "./motion.ts";
import { holdTicks } from "./nursing.ts";
import { pitch } from "./terrain.ts";
import { catalog, x, z, type World } from "./world.ts";
type Animal = World["animals"][number];

// Anchor the calf below the mother's rear flank. Only the simulation's
// recorded transfer starts this motion, including after a mid-bout load.
export function podCare(a: Animal, b: Animal, now: number, yaw: number) {
  const young = a.parents?.dam === b.id;
  const [calf, dam] = young ? [a, b] : [b, a];
  if (
    !isCetacean(calf.species) ||
    !calf.contact ||
    calf.parents?.dam !== dam.id ||
    calf.contact.peer !== dam.id ||
    dam.contact?.peer !== calf.id ||
    calf.t ||
    dam.t ||
    calf.path.length ||
    dam.path.length
  )
    return;
  const start = calf.contact.since + recognitionTicks - 1;
  const t = now - start;
  if (
    t < 0 ||
    t >= holdTicks ||
    !calf.journal?.some(
      (e) => e.at === start && e.kind === "接受哺乳" && e.value === dam.id,
    )
  )
    return;
  const weight = ease(t / 10) * ease((holdTicks - t) / 10);
  const dx = x(dam.p) - x(calf.p),
    dz = z(dam.p) - z(calf.p);
  const length = catalog[calf.species].length;
  const adult = length * visibleGrowth(dam, now).scale;
  const gap = length * visibleGrowth(calf, now).scale * 0.45 + adult * 0.082;
  const reach = (pitch - gap) * weight * (young ? 0.52 : -0.48);
  const flank = young ? -0.18 * adult * weight : 0;
  const turn = ease(t / 7) * ease((holdTicks - t) / 7);
  const face = Math.atan2(dz, -dx) + (young ? 0 : Math.PI / 2);
  return {
    dx: dx * reach + dz * flank,
    dz: dz * reach - dx * flank,
    yaw: yaw + angleDelta(yaw, face) * turn,
    depth: young ? adult * 0.126 * weight : 0,
    tilt: young ? -(0.16 + 0.025 * Math.sin(t * 1.7)) * weight : 0,
    roll: young ? 0 : 0.13 * weight,
    weight,
  };
}
