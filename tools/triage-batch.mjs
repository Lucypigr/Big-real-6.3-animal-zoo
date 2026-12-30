import assert from "node:assert/strict";
import { demo, tick, edit, toolCost } from "../src/world.ts";
import { borrow, terms } from "../src/finance.ts";
import { recruit } from "../src/vet.ts";
import { toggleLife, windowTicks } from "../src/lifetime.ts";
import { triage, expedite } from "../src/triage.ts";
import { rigContracts } from "../src/fauna.ts";
import { decode } from "../src/archive.ts";
const rows = [];
for (const { species, domain } of rigContracts.values()) {
  const w = demo(species);
  w.open = false;
  const budget = w.cash;
  const error = recruit(w);
  if (w.vet) w.vet.auto = false;
  toggleLife(w);
  w.animals[1].health = 0;
  tick(w);
  w.animals[0].health = 0;
  tick(w);
  const unchanged = structuredClone(w);
  const trial = triage(w);
  assert.deepEqual(w, unchanged);
  expedite(w);
  const replay = decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
  assert.deepEqual(replay, w);
  for (let i = 0; i < windowTicks; i++) tick(replay);
  const late = [];
  for (const row of trial.rows) {
    const visit = replay.vet?.history.find(
      (r) => r.id === row.id && r.outcome === "已治療",
    );
    const loss = replay.life.records.find((r) => r.animal.id === row.id);
    const event = visit ?? loss;
    assert.ok(event, species);
    const elapsed = ((event.at - w.time) / 10).toFixed(1);
    assert.equal(
      row.priority,
      elapsed + " 秒" + (visit ? "治療" : "離世"),
      species,
    );
    if (!visit) late.push(row.id);
  }
  // Try immediate care from the original paused state, with its actual cash.
  const manual = [];
  for (const id of late) {
    const a = unchanged.animals.find((a) => a.id === id);
    const before = unchanged.cash;
    const issue = edit(unchanged, a.p, "治療");
    if (!issue) {
      assert.equal(a.health, 100);
      assert.equal(before - unchanged.cash, toolCost("治療"));
    }
    if (issue) {
      assert.equal(issue, "資金不足");
      assert.equal(unchanged.cash, before);
      assert.equal(borrow(unchanged, terms[0]), "");
      assert.equal(edit(unchanged, a.p, "治療"), "");
      assert.equal(unchanged.cash, before + terms[0] - toolCost("治療"));
      assert.equal(a.health, 100);
      const saved = decode(
        JSON.stringify({ world: unchanged, date: "2026-12-30" }),
      ).world;
      assert.deepEqual(saved, unchanged);
      manual.push({ id, issue, loan: terms[0], balance: saved.cash });
    } else manual.push({ id, issue });
  }
  rows.push({
    species,
    domain,
    budget,
    error,
    priority: trial.rows.map((r) => r.priority),
    manual,
  });
}
console.log(JSON.stringify(rows, null, 2));
