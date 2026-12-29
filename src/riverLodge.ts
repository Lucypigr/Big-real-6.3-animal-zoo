import { edit, upkeep, type World } from "./world.ts";
import { groundPlan, dispatch } from "./balloon.ts";
import { upgradeInn } from "./inn.ts";
// Keep the two bridgeheads free for circulating visitors and deliveries.
export function lodgePlan(source: World): { world?: World; error?: string } {
  if (
    source.land[67].type !== "觀景臺" ||
    source.land[48].type !== "茶屋" ||
    source.land[55].type !== "步道"
  )
    return { error: "先完成雙岸羚谷，保留南岸觀景臺、茶屋與東側步道。" };
  if (source.land[56].type !== "草地") return { error: "東岸旅宿用地已占用" };
  const flight = groundPlan(source, 34, 49);
  if (!flight.world) return { error: flight.error };
  const w = flight.world;
  const error = edit(w, 56, "驛站") || upgradeInn(w, 56) || dispatch(w);
  if (error) return { error };
  w.parties = true;
  return { world: w };
}
export function lodgePanel(
  w: World,
  p: HTMLElement,
  action: (label: string, fn: () => void) => unknown,
  apply: (world: World) => void,
  back: () => void,
) {
  const plan = lodgePlan(w);
  p.textContent =
    "雙岸擴建 · 西側茶屋前設繫留氣球，東側新建雙床旅宿。完工會開放分組入園、聘房務員及啟航。營運可調票價與房價，檢修後須重新啟航。\n" +
    (plan.world
      ? "建造與聘金 $" +
        (w.cash - plan.world.cash) +
        " · 全園維護 $" +
        upkeep(plan.world) +
        " · 須另留 $6 啟航，另計房務與飛行成本"
      : plan.error);
  if (plan.world) action("建造湖畔旅宿與氣球", () => apply(plan.world!));
  action("返回建造", back);
}
