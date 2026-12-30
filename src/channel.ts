import { allNear } from "./board.ts";
import { near, type World } from "./world.ts";

type Fish = World["animals"][number];

// In an unbranched open chain, order cannot change. Fish i must leave
// room for i predecessors and n-1-i successors, including around bends.
export function channel(cells: Set<number>, residents: Fish[]) {
  if (residents.length < 2 || cells.size <= residents.length) return;
  const adjacent = (p: number) => allNear(p).filter((q) => cells.has(q));
  let end: number | undefined;
  for (const p of cells) {
    const degree = adjacent(p).length;
    if (degree > 2) return;
    if (degree === 1 && (end === undefined || p < end)) end = p;
  }
  if (end === undefined) return;
  const path = [end];
  const index = new Map([[end, 0]]);
  for (const p of path) {
    const q = adjacent(p).find((v) => !index.has(v));
    if (q === undefined) break;
    index.set(q, path.length);
    path.push(q);
  }
  if (path.length !== cells.size) return;
  const at = (a: Fish) => index.get(a.p)!;
  const ordered = residents.slice().sort((a, b) => at(a) - at(b));
  const rank = new Map(ordered.map((a, i) => [a.id, i]));
  const range = (a: Fish) => {
    const first = rank.get(a.id)!;
    return path.slice(first, first + cells.size - residents.length + 1);
  };
  return { path, ordered, range, at, rank };
}

export type Channel = NonNullable<ReturnType<typeof channel>>;

// Advance a line one free cell at a time. Only request moves through the
// existing reservation system, never move a fish or transfer food here.
export function channelPlan(
  line: Channel,
  queue: Fish[],
  feeding: (p: number) => boolean,
) {
  const { path, ordered, rank, at } = line;
  const stops = path.flatMap((p, i) => (feeding(p) ? [i] : []));
  const moves = new Map<number, { p: number; yielding: boolean }>();
  // The number of vacant cells before a fish is nondecreasing in rank.
  // Pin the hungriest fish first. Later diners can use independent stops
  // only if the remaining fish still fit on each side of every stop.
  const slots = new Map<number, number>();
  for (const a of queue) {
    const i = rank.get(a.id)!;
    let low = 0,
      high = path.length - ordered.length;
    for (const [j, gap] of slots) {
      if (j < i) low = Math.max(low, gap);
      else high = Math.min(high, gap);
    }
    let target: number | undefined;
    for (const stop of stops) {
      if (stop - i < low || stop - i > high) continue;
      if (
        target === undefined ||
        Math.abs(stop - at(a)) < Math.abs(target - at(a))
      )
        target = stop;
    }
    if (target !== undefined) slots.set(i, target - i);
  }
  for (const [i, a] of ordered.entries()) {
    let dest = at(a);
    for (const [j, gap] of slots) {
      if (j === i) dest = i + gap;
      else if (j < i) dest = Math.max(dest, i + gap);
      else dest = Math.min(dest, i + gap);
    }
    if (dest !== at(a))
      moves.set(a.id, {
        p: path[at(a) + Math.sign(dest - at(a))],
        yielding: !slots.has(i),
      });
  }
  return moves;
}

// On a tree with a single empty cell, sliding the vacancy round a branch
// and back undoes every swap. Each resident can occupy only its original
// cell or its first step toward that vacancy. Cyclic basins need a different
// analysis; never report this restriction for them.
export function forkReach(cells: Set<number>, residents: Fish[], fish: Fish) {
  if (residents.length + 1 !== cells.size || residents.length < 3) return;
  const occupied = new Set(residents.map((b) => b.p));
  if (occupied.size !== residents.length || !occupied.has(fish.p)) return;
  const gap = [...cells].find((p) => !occupied.has(p));
  if (gap === undefined) return;
  const toward = new Map([[gap, gap]]);
  let fork = false;
  for (const [p, parent] of toward) {
    let degree = 0;
    for (const n of allNear(p)) {
      if (!cells.has(n)) continue;
      degree++;
      if (n === parent) continue;
      if (toward.has(n)) return;
      toward.set(n, p);
    }
    if (degree > 2) fork = true;
  }
  if (!fork || toward.size !== cells.size) return;
  return [fish.p, toward.get(fish.p)!];
}
