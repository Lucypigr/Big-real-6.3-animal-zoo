import { borrow } from "../src/finance.ts";
import { setCircuit, catalog, demo, edit, tick } from "../src/world.ts";
import { toggleDepot } from "../src/depot.ts";
import { relayStart } from "../src/relay.ts";
import { decode } from "../src/archive.ts";
import { evidence, version } from "./evidence.mjs";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const cases = [];
const amount = process.env.CART ? Number(process.env.CART) : 0;
for (const species of Object.keys(catalog).filter(
  (k) => catalog[k].domain === "水生",
)) {
  const w = demo(species);
  const loan = w.cash < 155 + (amount ? 180 : 0);
  if (loan) assert.equal(borrow(w, 600), "", species);
  const trays = w.land.flatMap((c, p) => (c.type === "食臺" ? [p] : []));
  const [from, to] = trays;
  assert.ok(trays.length >= 2, species);
  assert.equal(edit(w, from, "補料"), "", species);
  assert.equal(toggleDepot(w), "", species);
  if (amount) assert.equal(setCircuit(w, true), "", species);
  assert.equal(relayStart(w, from, to, amount || 5), "", species);
  let copy, pickup;
  while (w.depot.relay && w.time < 1200) {
    tick(w);
    if (copy) tick(copy);
    if (!copy && w.depot.relay?.phase === "送達") {
      pickup = w.time;
      copy = decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
    }
  }
  assert.equal(w.depot.moved, 1, species);
  assert.equal(w.depot.used, 0, species);
  if (amount) {
    assert.equal(w.keeper.cart.load, 0);
    assert.equal(w.keeper.cart.drops, 0);
  }
  assert.deepEqual(w, copy, species);
  cases.push({
    species,
    loan,
    from,
    to,
    pickup,
    done: w.time,
    stock: [w.land[from].stock, w.land[to].stock],
  });
}
writeFileSync(
  evidence(amount ? "relay-cart" + amount : "relay"),
  JSON.stringify({ version, cases }, null, 2) + "\n",
);
console.log(cases.length, Math.max(...cases.map((c) => c.done)));
