import { gate, setCircuit, type World } from "./world.ts";
import { amenityPlan, configure } from "./amenities.ts";

// The two sites share the entrance. Commit both, prices and distribution
// together, or leave the original park and any delivery in progress intact.
export function entrancePlan(
  source: World,
  cart: boolean,
): { world?: World; error?: string; cost?: number } {
  if (cart && (!source.keeper || !source.staff))
    return { error: "請先在營運聘請補給員" };
  if (cart && source.keeper?.cart?.returning) return { error: "請等退車完成" };
  let w = source;
  for (const [p, kind] of [
    [gate - 1, "公廁"],
    [gate + 1, "飲水站"],
  ] as const) {
    if (w.land[p].type !== "草地")
      return { error: "入口左右各需一格空地，既有設施會保留" };
    const plan = amenityPlan(w, p, kind);
    if (!plan.world) return { error: plan.error };
    w = plan.world;
    if (cart) {
      const error = configure(w, p, 4, 4);
      if (error) return { error };
    }
  }
  if (cart && !w.keeper?.cart) {
    const error = setCircuit(w, true);
    if (error) return { error };
  }
  w.parties = true;
  return { world: w, cost: w.spent - source.spent };
}
