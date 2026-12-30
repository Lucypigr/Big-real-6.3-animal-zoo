import { newPark } from "../src/regions.ts";
import assert from "node:assert/strict";
import { fresh, edit, tick, gate } from "../src/world.ts";
import { herdPark } from "../src/riverPark.ts";
import { borrow, emergency } from "../src/finance.ts";
import { recruit, toggleRelief, toggleCircuit } from "../src/vet.ts";
import { clinicPlan, fitBench, blocked } from "../src/clinic.ts";
import { scheduleChecks } from "../src/rounds.ts";
import { decode } from "../src/archive.ts";
function setup(seed, funded) {
  const source = funded ? newPark("沙盒", 0, 0, seed, ["創作資金"]) : fresh();
  source.land = fresh().land;
  let w = herdPark(source).world;
  if (!funded) assert.equal(borrow(w, 3600), "");
  assert.equal(recruit(w), "");
  for (const p of [84, 96, 97])
    assert.equal(edit(w, p, "旋角羚", false, "雌"), "");
  w = clinicPlan(w, 34).world;
  assert.equal(fitBench(w), "");
  w.open = true;
  w.seed = seed;
  const v = w.vet;
  if (process.env.CIRCUIT) toggleCircuit(v);
  v.auto = false;
  v.zone = "西區";
  toggleRelief(v);
  v.clinic.auto = v.clinic.bench.auto = true;
  for (const a of w.animals) a.health = 72;
  scheduleChecks(
    w,
    w.animals.map((a) => a.id),
    1,
  );
  return w;
}
const results = [];
for (const mode of ["沙盒", "貸款", "紓困"])
  for (const seed of [497, 20261228, 4294967295]) {
    const funded = mode === "沙盒";
    let w = setup(seed, funded);
    let aid;
    const visits = [],
      first = new Set();
    let steps = 0,
      prev = gate;
    for (let t = 1; t <= 7200; t++) {
      tick(w);
      if (
        mode === "紓困" &&
        !aid &&
        w.cash < 70 &&
        w.finance.loan &&
        !w.finance.loan.extended
      ) {
        assert.equal(emergency(w), "");
        aid = w.time;
      }
      const v = w.vet;
      if (v.staff.p !== prev) {
        steps++;
        prev = v.staff.p;
      }
      if (v.checks > visits.length) {
        const r = v.history.at(-1);
        visits.push([r.id, r.at, r.outcome]);
        if (r.outcome !== "缺藥") first.add(r.id);
      }
      if (t % 200 === 0)
        w = decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
      if (first.size === 6) break;
    }
    const v = w.vet;
    assert.deepEqual(
      decode(JSON.stringify({ world: w, date: "2026-12-30" })).world,
      w,
    );
    assert.equal(v.stock, 2 + v.packs * 3 - v.treatments);
    if (funded) assert.equal(first.size, 6);
    results.push({
      mode,
      aid,
      completed: first.size,
      circuit: !!v.circuit,
      seed,
      time: w.time,
      steps,
      visits,
      loads: v.clinic.loads,
      tunes: v.clinic.bench.uses,
      stock: v.stock,
      vet: w.finance.totals.vet,
      status: v.status,
      cash: w.cash,
      why: v.wear === 4 ? blocked(w, true) : !v.stock ? blocked(w) : "",
      station: w.land[34].stock,
      wear: v.wear,
      position: v.staff.p,
    });
  }
console.log(JSON.stringify(results, null, 2));
