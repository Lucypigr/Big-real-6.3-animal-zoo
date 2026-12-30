import { due, windowTicks } from "./lifetime.ts";
import { inZone, request } from "./vet.ts";
import { tick, type World } from "./world.ts";

export function criticalPatients(w: World) {
  return w.animals
    .filter((a) => a.health === 0 && w.life?.critical[a.id] !== undefined)
    .sort((a, b) => due(w, a) - due(w, b) || a.id - b.id);
}

// Submit only reachable local appointments. Keep the current clinician's job,
// round ownership and the relative order of all non-emergency requests.
export function expedite(w: World) {
  const v = w.vet;
  const front: number[] = [];
  const reasons: Record<number, string> = {};
  for (const a of criticalPatients(w)) {
    if (!v) reasons[a.id] = "需聘獸醫";
    else if (v.target === a.id) reasons[a.id] = "已出診";
    else if (!inZone(a,v.zone,w)) reasons[a.id] = "超出工作區";
    else {
      const error = v.orders.includes(a.id) ? "" : request(w, a.id);
      if (error) reasons[a.id] = error;
      else front.push(a.id);
    }
  }
  if (v && front.length) {
    const ids = new Set(front);
    v.orders = [...front, ...v.orders.filter((id) => !ids.has(id))];
  }
  return { front, reasons };
}

function replay(w: World, ids: number[]) {
  const pending = new Set(ids);
  const results: Record<number, string> = {};
  const start = w.time;
  // Observe the first recovery or loss, not lifetime survival. The ordinary
  // life tick still handles age, safety holds and the exact deadline.
  while (pending.size && w.time - start < windowTicks) {
    const recorded = w.life!.records.length;
    tick(w);
    const elapsed = ((w.time - start) / 10).toFixed(1) + " 秒";
    for (const a of w.animals) {
      if (!pending.has(a.id)) continue;
      if (a.health > 0) results[a.id] = elapsed + "治療";
      else if (w.time >= due(w, a)) results[a.id] = "期限到，判定暫緩";
      else continue;
      pending.delete(a.id);
    }
    for (let i = recorded; i < w.life!.records.length; i++) {
      const id = w.life!.records[i].animal.id;
      if (pending.delete(id)) results[id] = elapsed + "離世";
    }
  }
  return results;
}

export function triage(w: World) {
  const patients = criticalPatients(w);
  const ids = patients.map((a) => a.id);
  const draft = structuredClone(w);
  const { front, reasons } = expedite(draft);
  const changed =
    JSON.stringify(w.vet?.orders) !== JSON.stringify(draft.vet?.orders);
  const original = replay(structuredClone(w), ids);
  const priority = changed ? replay(draft, ids) : original;
  return {
    front,
    changed,
    rows: patients.map((a) => ({
      id: a.id,
      species: a.species,
      seconds: Math.max(0, due(w, a) - w.time) / 10,
      reason: reasons[a.id],
      original: original[a.id],
      priority: priority[a.id],
    })),
  };
}
