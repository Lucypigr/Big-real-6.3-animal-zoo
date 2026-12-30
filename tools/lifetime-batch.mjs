import { evidence } from "./evidence.mjs";
// Replay a real nursery through both parents' deaths, without changing clocks.
// Health emergencies trigger the game's paid treatment action if affordable.
import { demo, tick, edit } from "../src/world.ts";
import { decode } from "../src/archive.ts";
import { begin, founderBalance } from "../src/family.ts";
import { pattern } from "../src/pigment.ts";
import { profile } from "../src/traits.ts";
import { toggleLife, lifespan } from "../src/lifetime.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = [];
for (const species of ["古巴鱷", "馬來長吻鱷", "盧佩龍", "密西西比短吻鱷", "澳洲淡水鱷", "歐鯽", "草魚", "赤狐", "棘背鰩", "黑鳶"]) {
  let w = demo(species, false, true);
  const rows = { species, checks: 0, care: 0 };
  const reload = () => {
    const loaded = decode(
      JSON.stringify({ world: w, date: "2026-12-30" }),
    ).world;
    assert.deepEqual(w, loaded);
    rows.checks++;
    w = loaded;
  };
  toggleLife(w);
  const ids = w.animals.map((a) => a.id);
  const end = Math.max(...w.animals.map(lifespan));
  assert.equal(begin(w, 1, 2), "");
  let child;
  const genes = (a) => ({
    id: a.id,
    parents: a.parents,
    coat: pattern(w, a),
    traits: profile(a),
  });
  while (w.time < end) {
    tick(w);
    if (!child && w.animals.length > ids.length)
      child = genes(w.animals.at(-1));
    if (w.time % 100 === 0) {
      for (const a of w.animals)
        if (a.health < 60 && !edit(w, a.p, "治療")) rows.care++;
    }
    if (w.time % 900 === 0 || w.life.records.at(-1)?.at === w.time) reload();
  }
  assert.ok(child);
  const survivor = w.animals.find((a) => a.id === child.id);
  assert.ok(survivor, species + " 子代未存活");
  assert.deepEqual(genes(survivor), child);
  assert.equal(founderBalance(w, species).effective, 2);
  assert.deepEqual(w.life.records.map((r) => r.animal.id).sort(), ids);
  assert.ok(w.life.records.every((r) => r.reason === "高齡"));
  Object.assign(rows, {
    end,
    cash: w.cash,
    visits: w.views,
    child,
    health: survivor.health,
    history: w.life.records.map((r) => [r.at, r.animal.id, r.reason]),
  });
  out.push(rows);
  console.log(species, end, rows.checks, rows.health, w.cash);
}
fs.writeFileSync(
  process.argv[2] ?? evidence("lifetime"),
  JSON.stringify(out, null, 2) + "\n",
);
