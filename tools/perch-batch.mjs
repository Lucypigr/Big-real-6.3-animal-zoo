import assert from "node:assert/strict";
import { tick, edit, links } from "../src/world.ts";
import { perchPond } from "../src/mixing.ts";
import { recruit, request } from "../src/vet.ts";
import { decode } from "../src/archive.ts";
const rows = [];
for (const dense of [false, true])
  for (const seed of [11, 29, 47, 61, 497, 983]) {
    const w = perchPond();
    w.seed = seed;
    if (dense)
      for (const p of [81, 83, 97]) assert.equal(edit(w, p, "黃鱸"), "");
    assert.equal(recruit(w), "");
    w.vet.auto = false;
    for (const id of [4, 1]) assert.equal(request(w, id), "");
    const ate = new Set(),
      visits = [];
    let copy;
    for (let n = 0; n < 1500; n++) {
      const before = w.vet.target,
        checks = w.vet.checks;
      tick(w);
      if (n === 150)
        copy = decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
      else if (copy) tick(copy);
      assert.equal(new Set(w.animals.map((a) => a.p)).size, w.animals.length);
      for (const a of w.animals) if (a.action === "進食") ate.add(a.id);
      if (w.vet.checks > checks) {
        assert.ok(
          links(w, w.vet.staff.p).includes(
            w.animals.find((a) => a.id === before).p,
          ),
        );
        visits.push([before, w.time]);
      }
    }
    assert.deepEqual(copy, w);
    assert.equal(ate.size, w.animals.length);
    assert.deepEqual(
      visits.map((v) => v[0]),
      [4, 1],
    );
    assert.ok(w.keeper.delivered > 0);
    rows.push({
      dense,
      seed,
      visits,
      ate: ate.size,
      maxHunger: Math.round(Math.max(...w.animals.map((a) => a.hunger))),
      deliveries: w.keeper.delivered,
    });
  }
console.log(JSON.stringify(rows, null, 2));
