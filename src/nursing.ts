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

// The live report and animation must use the same thresholds as the transfer.
// Contact timing stays separate: a missed bout cannot be retried every tick.
export function nursingBlock(w: World, dam: Animal, child: Animal) {
  if (!w.nursing) return "尚未開啟母乳照護";
  if (!nursingPair(dam, child, w.time)) return "不在母乳照護期";
  if (w.watch?.incident) return "安全事件中，先完成應變";
  if (w.vet?.ward?.ids.some((id) => id === dam.id || id === child.id))
    return "母幼休養中，請先確認出院條件";
  if (dam.health < 90) return "母獸健康不足 90，請安排巡診";
  if (dam.brood) return "母獸正進行繁育計畫";
  if (dam.thirst >= 40) return "母獸口渴，請確認飲水動線";
  if (dam.energy < 20) return "母獸體力不足 20，等待休息";
  if (dam.hunger >= 42) return "母獸需要進食，請檢查食臺";
  if (child.hunger < 15) return "幼體暫時吃飽了";
  if (!hasMeal(dam)) return "等待母獸下一餐，請確認食臺有料";
  if (isCetacean(child.species)) {
    const limit = pods[child.species].dive;
    for (const a of [dam, child]) {
      if (w.time - (a.lastAir ?? 0) + holdTicks >= limit)
        return (a === dam ? "母豚" : "幼豚") + "需先換氣";
    }
    if (dam.t || child.t || dam.path.length || child.path.length)
      return "等待母幼停游";
  }
}

export function nursingStatus(
  w: World,
  dam: Animal | undefined,
  child: Animal,
) {
  if (!dam) return "母獸不在園內，請確認幼體能自行取食";
  const meeting = child.contact;
  const ticks =
    meeting?.peer === dam.id && dam.contact?.peer === child.id
      ? w.time - meeting.since + 1
      : 0;
  if (
    meeting &&
    ticks >= recognitionTicks &&
    child.journal?.some(
      (e) =>
        e.kind === "接受哺乳" &&
        e.value === dam.id &&
        e.at === meeting.since + recognitionTicks - 1,
    )
  )
    return "本次已哺乳 · 轉移 15 點營養";
  const block = nursingBlock(w, dam, child);
  if (block) return block;
  if (ticks >= recognitionTicks) return "本次未哺乳，等待下次接觸";
  return ticks
    ? "母幼接觸 " + (ticks / 10).toFixed(1) + " / 1 秒"
    : "已備餐，等待母幼靠近";
}

export function nurse(w: World, index: Map<number, Animal>) {
  if (!w.nursing || w.watch?.incident) return;
  for (const child of w.animals) {
    const meeting = child.contact;
    if (
      !meeting ||
      child.parents?.dam !== meeting.peer ||
      w.time - meeting.since + 1 !== recognitionTicks
    )
      continue;
    const dam = index.get(meeting.peer);
    if (!dam || dam.contact?.peer !== child.id || nursingBlock(w, dam, child))
      continue;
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
