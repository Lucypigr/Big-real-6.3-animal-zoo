import { channel, forkReach } from "./channel.ts";
import { near, x, z, pondAccess, type World } from "./world.ts";
import { isPercid, percidSocial } from "./school.ts";

type Animal = World["animals"][number];
export function schooling(a: Animal) {
  return (
    a.species === "歐鯽" || a.species === "草魚" || a.species === "錦鯉" || (isPercid(a.species) && percidSocial(a.species))
  );
}
// Water distance, not a straight line across a spit of land.
function water(w: World, start: number, radius: number) {
  const map = new Map([[start, 0]]);
  for (const [p, d] of map)
    if (d < radius)
      for (const n of near(p, w))
        if (
          !map.has(n) &&
          w.land[n].type === "池塘" &&
          w.land[n].h === w.land[start].h
        )
          map.set(n, d + 1);
  return map;
}
export function neighbours(w: World, a: Animal) {
  const local = water(w, a.p, 4);
  return w.animals.filter(
    (b) => b !== a && b.species === a.species && local.has(b.p),
  );
}
// Only bias the original patrol lottery. Keep every legal exit possible,
// and consume the same one draw as a solitary swimmer.
export function swimStep(w: World, a: Animal, options: number[], roll: number) {
  const normal = options[Math.floor(roll * options.length)];
  if (
    options.length < 2 ||
    !w.society?.active ||
    !w.society.herds ||
    !schooling(a)
  )
    return normal;
  const peers = neighbours(w, a);
  if (peers.length < 2) return normal;
  const weights = options.map((p) => {
    const distance = water(w, p, 5);
    let pull = 0,
      heading = 0;
    for (const b of peers) {
      const gap = distance.get(b.p) ?? 6;
      pull += Math.min(0, 2 - gap);
      const next = b.path[0];
      if (next !== undefined && b.action === "巡遊") {
        heading +=
          (x(p) - x(a.p)) * (x(next) - x(b.p)) +
          (z(p) - z(a.p)) * (z(next) - z(b.p));
      }
    }
    const exits = near(p, w).filter((n) => distance.get(n) === 1).length;
    return (
      Math.exp((1.3 * pull + heading * 0.9) / peers.length) *
      (exits === 1 ? 0.25 : 1)
    );
  });
  let r = roll * weights.reduce((s, v) => s + v, 0);
  for (const [i, v] of weights.entries()) if ((r -= v) < 0) return options[i];
  return normal;
}

// Diagnose the entire connected school, even when the selected fish can eat.
export function feedingAlert(w: World, a: Animal) {
  const { cells } = pondAccess(w, a.p);
  const residents = w.animals.filter((b) => cells.has(b.p));
  const line = channel(cells, residents);
  const lanes = new Set(
    [...cells].filter((p) =>
      near(p, w).some(
        (n) =>
          w.land[n].type === "食臺" &&
          w.land[n].h === w.land[p].h &&
          w.land[n].stock > 0,
      ),
    ),
  );
  if (!lanes.size) return "同池無供餐，請在同高岸邊建食臺或補料";
  const blocked = residents.filter(
    (b) =>
      b.species === a.species &&
      !(line?.range(b) ?? forkReach(cells, residents, b) ?? [...lanes]).some(
        (p) => lanes.has(p),
      ),
  );
  if (!blocked.length) return "";
  return (
    "無法取食 " +
    blocked.map((b) => "#" + b.id).join("、") +
    "，請在可停靠區增設食臺或補料"
  );
}
