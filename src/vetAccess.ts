import { request, inZone, vetWay } from "./vet.ts";
import {
  catalog,
  edit,
  gate,
  links,
  pondAccess,
  toolCost,
  type World,
} from "./world.ts";

type Plan = {
  path: number[];
  doors: number[];
  cost: number;
  reason: string;
  draft?: World;
};

// A gate costs more than every step of a simple path combined. This keeps
// free detours ahead of new work, then minimizes walking among equal quotes.
function approach(
  w: World,
  patient: World["animals"][number],
  excluded: Set<number>,
) {
  const pond = catalog[patient.species].domain === "水生";
  const cells = pond ? pondAccess(w, patient.p).cells : new Set([patient.p]);
  const ends = new Set<number>();
  for (const cell of cells)
    for (const p of links(w, cell))
      if (!pond || w.land[p].h === w.land[cell].h) ends.add(p);
  const queue = new Set([gate]),
    prev = new Map<number, number>();
  const cost = w.land.map(() => Infinity);
  cost[gate] = 0;
  while (queue.size) {
    let p = -1;
    for (const n of queue) if (p === -1 || cost[n] < cost[p]) p = n;
    queue.delete(p);
    if (ends.has(p)) {
      const path = [p];
      while (p !== gate) {
        p = prev.get(p)!;
        path.push(p);
      }
      return path.reverse();
    }
    for (const n of links(w, p)) {
      const tile = w.land[n].type;
      if (cells.has(n) || excluded.has(n) || (!vetWay(tile) && tile !== "圍欄"))
        continue;
      const score = cost[p] + 1 + (tile === "圍欄" ? w.land.length : 0);
      if (score >= cost[n]) continue;
      cost[n] = score;
      prev.set(n, p);
      queue.add(n);
    }
  }
}

export function vetAccess(w: World, id: number): Plan {
  const patient = w.animals.find((a) => a.id === id);
  const empty = (reason: string): Plan => ({
    path: [],
    doors: [],
    cost: 0,
    reason,
  });
  if (!w.vet || !patient) return empty("請先聘任獸醫並選擇個體");
  const excluded = new Set<number>();
  let last = "";
  for (;;) {
    const path = approach(w, patient, excluded);
    if (!path)
      return empty(last || "無可用通路，請調整高差、同高岸線或設施位置");
    const doors = path.filter((p) => w.land[p].type === "圍欄");
    const cost = doors.length * toolCost("工作門");
    if (!doors.length)
      return { path, doors, cost, reason: "已有通路，無須施工" };
    if (w.cash < cost)
      return {
        path,
        doors,
        cost,
        reason: "資金不足，尚缺 $" + (cost - w.cash),
      };
    // Discard the entire trial on any construction lock, then try a bypass.
    const draft = structuredClone(w);
    let retry = false;
    for (const door of doors) {
      const reason = edit(draft, door, "工作門");
      if (reason) {
        excluded.add(door);
        last = reason;
        retry = true;
        break;
      }
    }
    if (!retry) return { path, doors, cost, reason: "", draft };
  }
}

// Test the same admission rules on private queues. Only previously blocked
// water cases made reachable by this construction can join the combined order.
export function visitQuote(w: World, id: number) {
  const plan = vetAccess(w, id);
  const patient = w.animals.find((a) => a.id === id);
  const outside = !!(patient && w.vet && !inZone(patient,w.vet.zone,w));
  const added: number[] = [];
  if (!plan.draft || outside) return { ...plan, outside, added, booked: undefined };
  const before = structuredClone(w),
    after = structuredClone(plan.draft);
  for (const a of w.animals
    .filter((a) => a.waterInjury)
    .sort((a, b) => a.health - b.health)) {
    if (request(before, a.id) && !request(after, a.id)) added.push(a.id);
  }
  return { ...plan, outside, added, booked: added.length ? after : undefined };
}
