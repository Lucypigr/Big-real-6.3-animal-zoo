import { caregiver } from "./family.ts";
import { logEvent } from "./journal.ts";
import { catalog, type World } from "./world.ts";

type Animal = World["animals"][number];
type Tray = World["land"][number];
export type Share = { parent: number; child: number; at: number };
export const shelfLife = 360;
export const familySlot = 19;

export function eligible(parent: Animal, child: Animal, time: number) {
  return (
    parent.species === child.species &&
    catalog[parent.species].domain === "飛行" &&
    child.rearedSince !== undefined &&
    child.rearedSince <= time &&
    caregiver(child, parent, time)
  );
}

// A parent leaves one intact serving on the rim after swallowing its own.
// The serving stays in the stock count until somebody actually eats it.
export function leaveShare(w: World, parent: Animal) {
  const tray = w.land[parent.p];
  if (
    tray.type !== "食臺" ||
    tray.share ||
    !tray.stock ||
    tray.stock > familySlot ||
    parent.mealPortion === undefined ||
    parent.timer !== 4 ||
    parent.action !== "進食" ||
    catalog[parent.species].domain !== "飛行"
  )
    return;
  let recipient: Animal | undefined;
  for (const a of w.animals) {
    if (
      !a.parents ||
      !eligible(parent, a, w.time) ||
      a.action === "進食" ||
      (recipient &&
        (a.hunger < recipient.hunger ||
          (a.hunger === recipient.hunger && a.id > recipient.id)))
    )
      continue;
    if (!w.land.some((c) => c.share?.child === a.id)) recipient = a;
  }
  if (recipient)
    tray.share = { parent: parent.id, child: recipient.id, at: w.time };
}
export function expireShares(w: World, index: Map<number, Animal>) {
  for (const c of w.land) {
    const s = c.share;
    if (!s) continue;
    const parent = index.get(s.parent),
      child = index.get(s.child);
    if (
      !parent ||
      !child ||
      w.time - s.at >= shelfLife ||
      !eligible(parent, child, w.time)
    )
      delete c.share;
  }
}
export function takePortion(
  tray: Tray,
  a: Animal,
  index: Map<number, Animal>,
  time: number,
) {
  const s = tray.share;
  if (!tray.stock) throw Error("空食臺");
  tray.stock--;
  if (!s) return tray.stock;
  if (s.child === a.id) {
    logEvent(index.get(s.parent)!, time, "分食給", a.id);
    logEvent(a, time, "取用留食", s.parent);
  } else if (tray.stock > 0) return tray.stock - 1;
  // No food lockout: in a shortage another animal can take the last fish.
  delete tray.share;
  return familySlot;
}
