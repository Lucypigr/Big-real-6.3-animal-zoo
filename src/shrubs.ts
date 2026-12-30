import type { World } from "./world.ts";
import { allocate } from "./finance.ts";

export const bushes = ["山蕨", "金葉灌木", "白花灌木"] as const;
export type Bush = (typeof bushes)[number];
export function validBush(type: string, b: unknown) {
  return (
    b === undefined ||
    ((type === "草地" || type === "林木") && bushes.some((n) => n === b))
  );
}
export const bushPrice = (b?: Bush) =>
  b === undefined ? 4 : b === "山蕨" ? 15 : b === "金葉灌木" ? 22 : 26;
export function transplant(w: World, p: number, b?: Bush) {
  const c = w.land[p];
  if (c.bush === b) return;
  if (b) c.bush = b;
  else delete c.bush;
  const cost = bushPrice(b);
  w.cash -= cost;
  w.spent += cost;
  allocate(w, "construction", cost, p);
}
