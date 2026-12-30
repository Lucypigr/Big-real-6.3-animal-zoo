// Compare only the west feeding ledge. Keep the east gate and initial animals.
import {
  demo,
  edit,
  tick,
  deliveryPath,
  gate,
  pondAccess,
} from "../src/world.ts";
import { begin } from "../src/family.ts";
import { evidence, version } from "./evidence.mjs";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const rows = [];
for (const seed of [1, 4, 32, 192, 444, 718, 2920]) {
  const base = demo("鏈紋貓鯊", false, true);
  base.seed = seed;
  const pair = [];
  for (const count of [2, 3]) {
    const w = structuredClone(base);
    if (count === 2) assert.equal(edit(w, 124, "拆除"), "");
    const stations = pondAccess(w, w.animals[0].p).stations;
    assert.equal(stations.size, count);
    for (const p of stations) assert.ok(deliveryPath(w, gate, p));
    assert.equal(begin(w, 1, 2), "");
    let queue = 0;
    for (let n = 0; n < 6000 && !w.animals[0].brood?.laid; n++) {
      tick(w);
      if (w.animals.slice(0, 2).some((a) => a.action === "等候餵食")) queue++;
    }
    const dam = w.animals[0];
    assert.ok(dam.brood.laid);
    assert.equal(dam.contact.peer, 2);
    pair.push({ count, laid: dam.brood.laid, queue });
  }
  rows.push({ seed, pair });
}
writeFileSync(
  evidence("reef-pair"),
  JSON.stringify({ version, rows }, null, 2) + "\n",
);
console.table(
  rows.map(({ seed, pair: [a, b] }) => ({
    seed,
    two: a.laid,
    three: b.laid,
    queued2: a.queue,
    queued3: b.queue,
  })),
);
