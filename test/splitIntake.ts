import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, tick, links } from "../src/world.ts";
import { admission } from "../src/admission.ts";
import { compareIntake, metrics } from "../src/intakeStudy.ts";
import { decode } from "../src/archive.ts";

for (const species of ["普氏野馬", "平原斑馬"] as const)
  test(species + "分開落腳後擴欄、讀回，實際抵達食臺才進食", () => {
    const w = demo(species);
    const before = structuredClone(w);
    const report = compareIntake(
      w,
      species,
      81,
      "一對",
      undefined,
      false,
      undefined,
      true,
    );
    const best = report.options[0];
    assert.ok(metrics(best).wait < metrics(report.selected).wait);
    assert.equal(metrics(best).low, 100);
    const [p, q] = best.places;
    assert.ok(!links(w, p).includes(q));
    const expansion = compareIntake(w, species, p, "一對", undefined, true, q);
    const row = expansion.options[0];
    assert.deepEqual(row.places, [p, q]);
    const plan = admission(w, species, p, "一對", row.side, q);
    assert.ok(plan.next);
    assert.equal(plan.gap, 0);
    const live = decode(
      JSON.stringify({ world: plan.next, date: "2026-12-30" }),
    ).world;
    assert.deepEqual(
      live.animals.slice(-2).map((a) => a.p),
      [p, q],
    );
    const arrivals = new Map<number, number>(),
      trays = new Set<number>();
    for (let step = 1; step <= row.duration; step++) {
      tick(live);
      for (const a of live.animals)
        if (!a.hunger && !arrivals.has(a.id)) {
          assert.equal(live.land[a.p].type, "食臺");
          assert.equal(a.action, "進食");
          arrivals.set(a.id, step);
          if (plan.added.some((b) => b.id === a.id)) trays.add(a.p);
        }
    }
    assert.equal(trays.size, 2);
    assert.equal(live.cash, row.cash);
    assert.deepEqual(
      row.cohort.map((a) => a.firstMeal),
      row.cohort.map((a) => arrivals.get(a.id)),
    );
    assert.deepEqual(w, before);
  });
test("同格、跨欄、已有動物及食臺缺料時不得偷換落點或先扣款", () => {
  const w = demo("普氏野馬");
  w.land[96].stock = 0;
  const before = structuredClone(w);
  for (const q of [81, 1, w.animals[0].p]) {
    assert.ok(!admission(w, "普氏野馬", 81, "一對", undefined, q).next);
  }
  const report = compareIntake(
    w,
    "普氏野馬",
    81,
    "一對",
    undefined,
    false,
    undefined,
    true,
  );
  assert.equal(report.options.length, 0);
  assert.match(report.issues![0], /兩座/);
  assert.deepEqual(w, before);
});

test("移動中的恐爪龍保留下一格，不排擠其他可行方案", () => {
  const w = demo("恐爪龍");
  while (w.time < 4476) tick(w);
  const moving = w.animals.filter((a) => a.t > 0).map((a) => a.path[0]);
  assert.ok(moving.includes(82));
  const rows = compareIntake(
    w,
    "恐爪龍",
    109,
    "一對",
    undefined,
    false,
    undefined,
    true,
  ).options;
  assert.ok(rows.length);
  for (const r of rows) assert.ok(!r.places.some((p) => moving.includes(p)));
});
