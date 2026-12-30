import { deckLength } from "../src/carrierMesh.ts";
import { nursery } from "../src/growth.ts";
import { equipment, vehicle, handover } from "../src/escortVehicle.ts";
import { buildCanopy } from "../src/canopy.ts";
import { catalog, demo, fresh, tick } from "../src/world.ts";
import { commission, establish, nextTask, supplies } from "../src/institute.ts";
import { decode } from "../src/archive.ts";
import assert from "node:assert/strict";
const reload = (world) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
const rows = [];
function run(w, n) {
  for (let i = 0; i < n; i++) tick(w);
}
for (const species of Object.keys(catalog)) {
  const w = fresh();
  const fixture = demo(species, false, true);
  w.land = structuredClone(fixture.land);
  if (species.endsWith("獼猴")) assert.equal(buildCanopy(w, 141), "");
  w.seed += rows.length;
  assert.equal(establish(w), "");
  const s = w.institute;
  const refill = () => {
    if (!s.materials) assert.equal(supplies(w), "");
  };
  while (s.current?.phase !== "可安置") {
    assert.ok(w.time < 6000, species);
    refill();
    assert.equal(commission(w, species, nextTask(w, species)), "");
    run(w, s.current.due - w.time);
  }
  const id = w.next;
  const plots = [
    ...fixture.animals.map((a) => a.p),
    ...w.land
      .map((_, p) => p)
      .filter((p) => p % 15 >= 4 && p % 15 <= 10 && p >= 79 && p < 165),
  ];
  const reasons = new Set();
  for (const p of plots) {
    const reason = dispatch(w, p);
    if (!reason) break;
    reasons.add(reason);
  }
  if (!s.escort) {
    console.error(species, [...reasons]);
    continue;
  }
  const start = w.time;
  assert.equal(s.escort.cargo, species);
  const kind = equipment(s.escort);
  const capacity = kind === "提箱" ? 0.72 : deckLength[kind];
  assert.ok(
    capacity >= catalog[species].length * nursery[species].size,
    species + " 幼體超出載具長度",
  );
  if (catalog[species].domain === "飛行") assert.equal(kind, "通風籠車");
  assert.equal(kind, vehicle(species));
  if (catalog[species].domain === "水生") assert.equal(kind, "水槽車");
  run(w, 47);
  const old = structuredClone(w);
  delete old.institute.escort.cargo;
  const legacy = reload(old);
  assert.equal(equipment(legacy.institute.escort), "提箱");
  while (legacy.institute.escort && legacy.time - start < 500) tick(legacy);
  assert.equal(legacy.animals[0].species, species);
  assert.equal(legacy.institute.escort, undefined);
  let delivered = false;
  let work = 0;
  const save = reload(w);
  while (s.escort && w.time - start < 500) {
    work = Math.max(work, s.escort.work);
    tick(w);
    tick(save);
    if (!delivered && s.escort?.delivered) {
      delivered = true;
      assert.equal(work + 1, handover[kind]);
      assert.equal(equipment(s.escort), kind);
      assert.deepEqual(reload(w), w);
    }
  }
  assert.ok(delivered);
  assert.deepEqual(save, w);
  assert.equal(s.escort, undefined);
  assert.equal(w.next, id + 1, species + " " + s.last);
  assert.equal(w.animals[0].species, species);
  assert.equal(w.animals[0].id, id);
  assert.deepEqual(reload(w), w);
  rows.push([species, w.time - start]);
}
console.log(
  rows.length,
  Math.min(...rows.map((r) => r[1])),
  Math.max(...rows.map((r) => r[1])),
);
assert.equal(rows.length, Object.keys(catalog).length);
import { dispatch } from "../src/transfer.ts";
for (const [kind, group] of Object.entries(
  Object.groupBy(rows, ([n]) => vehicle(n)),
)) {
  const times = group.map(([, ticks]) => ticks);
  console.log(kind, group.length, Math.min(...times), Math.max(...times));
}
