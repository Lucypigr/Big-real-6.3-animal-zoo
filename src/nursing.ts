import { isCetacean, pods } from "./cetaceans.ts";

import { isDenMammal, isFox } from "./foxes.ts";
import { isGrazer } from "./equids.ts";
import { isSauropod } from "./sauropods.ts";
import { caregiver } from "./family.ts";
import { recognitionTicks } from "./encounters.ts";
import { logEvent } from "./journal.ts";
import type { World, Species } from "./world.ts";

type Animal = World["animals"][number];
export const mammalCare = (species: Species) =>
  isCetacean(species) ||
  isDenMammal(species) ||
  (isGrazer(species) && !isSauropod(species));

export function nursingPair(dam: Animal, child: Animal, at: number) {
  return (
    dam.species === child.species &&
    mammalCare(child.species) &&
    child.parents?.dam === dam.id &&
    child.rearedSince !== undefined &&
    child.rearedSince <= at &&
    caregiver(child, dam, at)
  );
}

// A meal was already debited from a tray. Transfer part of its benefit
// once, never create another portion or borrow against the next delivery.
export function hasMeal(dam: Animal) {
  const events = dam.journal ?? [];
  for (let i = events.length - 1; i >= 0; i--) {
    if (events[i].kind === "哺乳給") return false;
    if (events[i].kind === "進食") return true;
  }
  return false;
}

export const holdTicks = 28;
export function settled(w: World, dam: Animal, kit: Animal) {
  return (
    isFox(dam.species) &&
    [dam, kit].every(
      (a) => !a.t && !a.path.length && w.land[a.p].type === "草地",
    )
  );
}

export function nurse(w: World, index: Map<number, Animal>) {
  if (!w.nursing || w.watch?.incident) return;
  for (const child of w.animals) {
    const meeting = child.contact;
    if (
      !meeting ||
      child.parents?.dam !== meeting.peer ||
      w.time - meeting.since + 1 !== recognitionTicks ||
      child.hunger < 15
    )
      continue;
    const dam = index.get(meeting.peer);
    if (
      !dam ||
      dam.contact?.peer !== child.id ||
      !nursingPair(dam, child, w.time) ||
      dam.brood ||
      dam.hunger >= 42 ||
      dam.energy < 20 ||
      dam.health < 90 ||
      dam.thirst >= 40 ||
      !hasMeal(dam) ||
      w.vet?.ward?.ids.some((id) => id === dam.id || id === child.id)
    )
      continue;
    if (isCetacean(child.species)) {
      const limit = pods[child.species].dive;
      if (
        [dam, child].some(
          (a) =>
            a.t ||
            a.path.length ||
            w.time - (a.lastAir ?? 0) + holdTicks >= limit,
        )
      )
        continue;
    }
    if (isCetacean(child.species) || settled(w, dam, child)) {
      for (const a of [dam, child]) {
        a.timer = Math.max(a.timer, holdTicks);
        a.action = "社交";
      }
    }
    child.hunger -= 15;
    dam.hunger += 15;
    logEvent(dam, w.time, "哺乳給", child.id);
    logEvent(child, w.time, "接受哺乳", dam.id);
  }
}
