import { evidence } from "./evidence.mjs";
// From an empty plot, pay the ordinary construction, research and staffing costs.
// Keep the class, supply routes, litter and register running through 30 reloads.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { fresh, tick, edit, hire } from "../src/world.ts";
import { begin, progress } from "../src/tutorial.ts";
import { site } from "../src/lessonSite.ts";
import { remainingDens, expand } from "../src/blueprint.ts";
import { establish } from "../src/institute.ts";
import {
  recruitGuide,
  atBase,
  prepare,
  planGuide,
  duty,
  attendance,
} from "../src/docent.ts";
import { enableCleaning, installBin, recruitCleaner } from "../src/cleaning.ts";
import { assign } from "../src/workzones.ts";
import { statement } from "../src/finance.ts";
import { decode } from "../src/archive.ts";
import { toggleLife } from "../src/lifetime.ts";
const ok = (reason) => assert.equal(reason, "");
let w = fresh();
begin(w);
w.training.page = 1;
const spot = site(w);
ok(edit(w, spot.p, spot.tool));
w = expand(w, 0, false, remainingDens(w)).world;
assert.ok(progress(w)[1] && progress(w)[2]);
hire(w, true);
toggleLife(w);
w.open = true;
w.pricing.fee = 35;
for (let i = 0; i < 6000 && w.cash < 1200; i++) tick(w);
console.log("earned", w.time, w.cash);
ok(establish(w));
ok(recruitGuide(w));
ok(enableCleaning(w));
ok(recruitCleaner(w));
ok(installBin(w, 6));
ok(assign(w, "清潔員", [[6, 6]]));
ok(
  assign(w, "補給員", [
    [0, 111],
    [8, 119],
  ]),
);
for (const [p, c] of w.land.entries())
  if (c.type === "觀景臺") ok(planGuide(w, p));
ok(duty(w));
w.open = true;
const rows = [];
let printed = 0;
for (let i = 1; i <= 9000; i++) {
  tick(w);
  if (w.docent.books === 0 && atBase(w.docent) && w.cash >= 24) {
    ok(prepare(w, "教材"));
    printed++;
    ok(duty(w));
  }
  if (i % 300 !== 0) continue;
  const restored = decode(
    JSON.stringify({ world: w, date: "2026-12-30" }),
  ).world;
  assert.deepEqual(restored, w);
  w = restored;
  assert.equal(statement(w).closing, w.cash);
  assert.equal(w.docent.income, attendance(w.docent) * 6);
  assert.equal(w.docent.books + attendance(w.docent), 8 * (1 + printed));
  rows.push({
    tick: w.time,
    views: w.views,
    delivered: w.keeper.delivered,
    cleaned: w.cleaning.disposed + w.cleaning.recycled,
    trips: w.cleaning.trips,
    lessons: attendance(w.docent),
    income: w.docent.income,
    cash: w.cash,
    health: Math.min(...w.animals.map((a) => a.health)),
  });
}
const end = rows.at(-1);
console.log(end, w.docent.taught);
assert.ok(printed && end.lessons > 8 && end.trips > 0 && end.delivered > 0);
assert.equal(w.animals.length, 4);
assert.ok(w.docent.taught.赤狐 && w.docent.taught.北極狐);
writeFileSync(
  process.argv[2] ?? evidence("team-shift"),
  JSON.stringify(rows, null, 2) + "\n",
);
