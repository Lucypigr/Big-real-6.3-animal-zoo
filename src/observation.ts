import type { World } from "./world.ts";
import { familyContact } from "./family.ts";
type Animal = World["animals"][number];
type Guest = World["guests"][number];
const actions = [
  "伏低觀察",
  "逃避",
  "警戒",
  "追逐",
  "巡遊",
  "適應",
  "避讓",
  "覓食",
  "找水",
  "進食",
  "飲水",
  "休息",
  "等候餵食",
  "讓出水道",
  "受困",
  "短飛",
  "攀上樹架",
  "高臺觀望",
  "穿越樹冠",
  "攀下樹架",
  "互動",
  "親子互動",
  "活動",
] as const;
export type Observation = {
  at: number;
  subject: number;
  action: (typeof actions)[number];
  peer?: number;
};

// Use the same choice for the visitor's gaze and the completed visit.
export function subject(options: Animal[], g: Guest) {
  const preferred =
    options.find((a) => a.species !== g.seen && a.species === g.interest) ??
    options.find((a) => a.species !== g.seen);
  // Within the chosen species prefer an interaction both partners can be
  // seen in. Never bypass a visitor's interest or second-stop exclusion.
  if (!preferred || options.length < 3) return preferred;
  return (
    options.find(
      (a) =>
        a.species === preferred.species &&
        a.contact &&
        options.some((b) => b.id === a.contact!.peer),
    ) ?? preferred
  );
}

type Deck = World["land"][number];
export function watching(w: World, tile: number, visible: Animal[]) {
  const deck = w.land[tile];
  if (deck.type !== "觀景臺" || !deck.service) return;
  const guest = w.guests.find(
    (g) => g.id === deck.queue[0] && g.p === tile && g.phase === 0,
  );
  if (!guest) return;
  const animal = subject(visible, guest);
  return { guest, animal };
}

export function recentPair(deck: Deck) {
  return deck.lastView?.peer !== undefined ? deck.lastView : deck.lastPair;
}

// One bounded extra record per platform. Old saves whose lastView was
// already a pair retain it on the very first subsequent solo observation.
export function recordView(deck: Deck, observation: Observation) {
  const pair = recentPair(deck);
  if (observation.peer === undefined && pair) deck.lastPair = pair;
  else delete deck.lastPair;
  deck.lastView = observation;
}

export function observe(at: number, a: Animal, visible: Animal[]): Observation {
  const peer = a.contact && visible.find((b) => b.id === a.contact!.peer);
  if (peer)
    return {
      at,
      subject: a.id,
      peer: peer.id,
      action: familyContact(a, peer, at) ? "親子互動" : "互動",
    };
  const activity = actions.find(
    (s) => s === a.action && s !== "互動" && s !== "親子互動" && s !== "短飛",
  );
  return {
    at,
    subject: a.id,
    action: a.passage ? "短飛" : (activity ?? "活動"),
  };
}
export function validObservation(
  o: Observation,
  now: number,
  index: Map<number, Animal>,
) {
  const a = index.get(o?.subject);
  if (
    !a ||
    !Number.isSafeInteger(o.at) ||
    o.at < Math.max(1, a.rearedSince ?? 0) ||
    o.at > now ||
    !actions.includes(o.action)
  )
    return false;
  if (o.action !== "互動" && o.action !== "親子互動")
    return o.peer === undefined;
  const b = o.peer === undefined ? undefined : index.get(o.peer);
  return (
    !!b &&
    a !== b &&
    b.species === a.species &&
    (b.rearedSince ?? 0) <= o.at &&
    (o.action === "親子互動") === !!familyContact(a, b, o.at)
  );
}
export function describeView(w: World, o: Observation) {
  const a = w.animals.find((a) => a.id === o.subject)!;
  return (
    a.species +
    " " +
    a.id +
    (o.peer === undefined ? "" : " 與 " + o.peer) +
    " · " +
    o.action
  );
}
export function lastView(w: World, o: Observation) {
  const elapsed = Math.floor((w.time - o.at) / 10);
  const when =
    elapsed < 1
      ? "剛才"
      : elapsed < 60
        ? elapsed + " 秒前"
        : Math.floor(elapsed / 60) + " 分前";
  return when + " · " + describeView(w, o);
}
