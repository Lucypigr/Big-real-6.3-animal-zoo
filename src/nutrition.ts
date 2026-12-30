import { allocate } from "./finance.ts";
import { logEvent } from "./journal.ts";
import { recipe } from "./trayMenu.ts";
import type { World } from "./world.ts";

type Animal = World["animals"][number];
export const satietyTicks = 300;
export function validMeal(a: Animal) {
  const n = a.mealPlan;
  return (
    n === undefined ||
    n === -1 ||
    (Number.isSafeInteger(n) && n > 0 && n <= satietyTicks)
  );
}
export function orderMeal(w: World, a: Animal) {
  if (!w.animals.includes(a)) return "此動物已離園";
  if (a.mealPlan === -1) {
    delete a.mealPlan;
    return "已取消加強餐，未扣款";
  }
  if (a.mealPlan) return "加強餐仍在生效";
  if (w.cash < recipe(a).price) return "加強餐經費不足";
  a.mealPlan = -1;
  return "已預約，下次在食臺進食時扣款";
}
export function serveMeal(w: World, a: Animal) {
  if (a.mealPlan !== -1) return;
  const { price } = recipe(a);
  if (w.cash < price) {
    delete a.mealPlan;
    logEvent(a, w.time, "加強餐缺款");
    return;
  }
  w.cash -= price;
  w.spent += price;
  allocate(w, "care", price);
  a.mealPlan = satietyTicks;
  logEvent(a, w.time, "加強餐", price);
}
export function appetiteFactor(a: Animal) {
  if (!a.mealPlan || a.mealPlan < 0) return 1;
  if (--a.mealPlan === 0) delete a.mealPlan;
  return 0.5;
}
export function mealLabel(a: Animal) {
  const { name, price } = recipe(a);
  if (a.mealPlan === -1) return "取消加強餐 · " + name + " $" + price;
  if (a.mealPlan)
    return name + " · 飢餓增速減半，剩 " + Math.ceil(a.mealPlan / 10) + " 秒";
  return (
    "預約加強餐 · " +
    name +
    " $" +
    price +
    "\n下次到臺扣款，30 秒內飢餓增速減半"
  );
}
