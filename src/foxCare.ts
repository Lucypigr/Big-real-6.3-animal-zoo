import { isFox, foxSize, burrows } from "./foxes.ts";
import { visibleGrowth as growth } from "./growth.ts";
import { hasMeal, nursingPair, holdTicks, settled } from "./nursing.ts";
import { angleDelta, ease } from "./motion.ts";
import { x, z, type World } from "./world.ts";
import { pitch } from "./terrain.ts";
import { recognitionTicks } from "./encounters.ts";
type Animal = World["animals"][number];

// Interpolate inside the two occupied cells. Only a recorded feeding can
// sustain the pose beyond the normal recognition interval.
export function foxCare(
  w: World,
  a: Animal,
  b: Animal,
  now: number,
  yaw: number,
) {
  const young = a.parents?.dam === b.id;
  const [kit, dam] = young ? [a, b] : [b, a];
  if (
    !isFox(kit.species) ||
    !kit.contact ||
    !settled(w, dam, kit) ||
    !nursingPair(dam, kit, w.time)
  )
    return;
  const at = kit.contact.since + recognitionTicks - 1,
    t = now - at;
  if (t >= holdTicks) return;
  if (w.time < at) {
    if (
      !w.nursing ||
      !hasMeal(dam) ||
      dam.brood ||
      dam.health < 90 ||
      dam.energy < 20 ||
      dam.hunger >= 42 ||
      dam.thirst >= 40 ||
      kit.hunger < 15 ||
      w.watch?.incident ||
      w.vet?.ward?.ids.some((id) => id === a.id || id === b.id)
    )
      return;
  } else if (
    !kit.journal?.some(
      (e) => e.at === at && e.kind === "接受哺乳" && e.value === dam.id,
    )
  )
    return;
  const dx = x(dam.p) - x(kit.p),
    dz = z(dam.p) - z(kit.p);
  const facing = Math.atan2(dz, -dx);
  const approach = ease((t + 9) / 9);
  const retreat = ease((t - 13) / 15);
  const weight = approach - retreat;
  const alignment = ease((t + 9) / 5) * (1 - ease((t - 22) / 6));
  const size = foxSize(kit.species);
  const scale = growth(kit, now).scale;
  const space = (burrows[kit.species].lip * scale + 0.19 * growth(dam, now).scale) * size;
  const offset = (pitch - space) * weight * (young ? 0.53 : -0.47);
  // The dam approaches head-on and turns her flank toward the kit.
  const flank = ease((t + 6) / 6) * (1 - ease((t - 14) / 6));

  const suck = ease((t + 2) / 3) * (1 - ease((t - 11) / 3));
  return {
    dx: dx * offset,
    dz: dz * offset,
    yaw:
      yaw +
      angleDelta(yaw, young ? facing : facing + Math.PI) * alignment -
      (young ? 0 : (flank * Math.PI) / 2),
    pitch: young ? suck * (0.17 + 0.052 * Math.sin(t * 2.4)) : -0.18 * weight,
    glance: young ? 0 : -0.52 * weight,
    step: t < -0.35 || t > 13.35,
    reverse: t > 13,
    weight,
  };
}
