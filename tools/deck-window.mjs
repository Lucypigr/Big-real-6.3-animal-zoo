import assert from "node:assert/strict";
import { demo, tick, catalog, visibleAnimals } from "../src/world.ts";
import { subject, observe } from "../src/observation.ts";
for (const name of Object.keys(catalog)) {
  const w = demo(name);
  const deck = w.land[52],
    observations = new Map();
  let served = 0,
    blank = 0,
    lost = 0,
    recovered = 0;
  for (let i = 0; i < 3000 || w.guests.length; i++) {
    if (i === 3000) w.open = false;
    assert.ok(i < 4500);
    const previous = w.views;
    const head = w.guests.find((g) => g.id === deck.queue[0]);
    const observer = head && { ...head };
    tick(w);
    const visible = visibleAnimals(w, 52);
    if (head && head.id !== deck.queue[0]) {
      served++;
      const last = subject(visible, observer),
        prior = observations.get(head.id);
      const actual = last ? observe(w.time, last, visible) : prior;
      if (!actual) blank++;
      if (!last && prior) {
        if (w.views === previous) lost++;
        else recovered++;
      }
      if (!process.env.BASELINE) {
        assert.equal(w.views - previous, Number(!!actual), name + " " + w.time);
        if (actual) assert.deepEqual(deck.lastView, actual);
      }
      observations.delete(head.id);
    }
    const guest = w.guests.find((g) => g.id === deck.queue[0]);
    if (guest && deck.service) {
      const a = subject(visible, guest);
      if (a) observations.set(guest.id, observe(w.time, a, visible));
    }
  }
  assert.equal(w.views, served - blank - lost);
  console.log(
    JSON.stringify({
      name,
      served,
      blank,
      lost,
      recovered,
      views: w.views,
      sales: w.sales,
      tickets: w.tickets,
      clear: w.time,
    }),
  );
}
