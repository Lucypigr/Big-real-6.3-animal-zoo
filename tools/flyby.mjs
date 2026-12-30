import { begin } from "../src/family.ts";
import { demo, tick, catalog } from "../src/world.ts";
import { flightArc, altitude } from "../src/flight.ts";
import assert from "node:assert/strict";
const rows = [];
for (const species of Object.keys(catalog).filter(
  (s) => catalog[s].domain === "飛行",
)) {
  for (const paired of [false, true]) {
    const w = demo(species);
    if (paired) assert.equal(begin(w, 1, 2), "");
    let contacts = 0,
      airborne = 0,
      records = 0,
      falseMemories = 0,
      peak = 0,
      flights = 0;
    for (let i = 0; i < 6000 && !w.animals[0].brood?.laid; i++) {
      tick(w);
      const [a, b] = w.animals;
      let lift = 0;
      for (const actor of [a, b]) {
        if (
          !actor.path.length ||
          w.land[actor.p].type !== "草地" ||
          w.land[actor.path[0]].type !== "草地"
        )
          continue;
        if (
          !process.env.LEGACY &&
          actor.action === "社交" &&
          !actor.passage &&
          actor.path.length === 1 &&
          w.land[actor.p].h === w.land[actor.path[0]].h
        )
          continue;
        const arc = flightArc(
          actor.t,
          actor.passage?.length,
          actor.passage?.crossed,
        );
        lift = Math.max(
          lift,
          altitude(arc.lift, actor.passage?.length ?? 1, 0, 0),
        );
      }
      if (lift > 0) flights++;
      if (!a.contact) continue;
      assert.equal(b.contact.peer, a.id);
      contacts++;
      const recognized = a.memory?.at === w.time;
      if (recognized) records++;
      if (lift > 0) {
        airborne++;
        if (recognized) falseMemories++;
        peak = Math.max(peak, lift);
      }
    }
    rows.push({
      species,
      paired,
      steps: w.time,
      contacts,
      airborne,
      records,
      falseMemories,
      peak: +peak.toFixed(3),
      flights,
    });
  }
  const [solo, pair] = rows.slice(-2);
  assert.ok(
    solo.flights + pair.flights > 0 && solo.contacts + pair.contacts > 0,
  );
  assert.ok(pair.records > 0);
  if (!process.env.LEGACY) assert.equal(solo.airborne + pair.airborne, 0);
}
console.log(JSON.stringify(rows, null, 2));
