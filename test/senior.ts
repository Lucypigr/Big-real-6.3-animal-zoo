import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, tick, catalog, type World, type Species } from "../src/world.ts";
import { growth, seniorAt, nursery } from "../src/growth.ts";
import { energyCost, begin, familyPolicy } from "../src/family.ts";
import { decode } from "../src/archive.ts";
function load(world: World) {
  return decode(JSON.stringify({ world, date: "2026-12-30" })).world;
}
test("各物種幼體成熟後才開始計成年期，成年引進以到園時間起算", () => {
  for (const species of Object.keys(catalog) as Species[]) {
    const at = 37,
      span = nursery[species].minutes * 600;
    for (const a of [
      { species, rearedSince: at },
      { species, adultSince: at },
    ]) {
      const t = at + (a.rearedSince === undefined ? 4 : 5) * span;
      assert.equal(seniorAt(a), t);
      assert.equal(growth(a, t - 1).stage, "成年");
      assert.equal(growth(a, t).stage, "老年");
      assert.equal(growth(a, t).scale, 1);
    }
  }
});
test("成年個體跨入老年後增加行動耗能，保留家譜與日誌，停止新配對", () => {
  const w = demo(),
    a = w.animals[0];
  w.time = seniorAt(a) - 1;
  tick(w);
  assert.equal(a.journal?.find((e) => e.kind === "老年")?.at, w.time);
  const r = load(w);
  assert.match(begin(r, 1, 2), /高齡/);
  assert.ok(energyCost(a, w.time) > energyCost(a, w.time - 1));
  const b = load(r);
  b.animals[0].adultSince = b.time + 1;
  assert.throws(() => load(b));
});
test("個體節育可復原，已配對的動物保留繁育計畫並可在高齡時孵化", () => {
  const w = demo(),
    a = w.animals[0];
  assert.equal(familyPolicy(w, a), "");
  assert.match(begin(load(w), 1, 2), /節育/);
  familyPolicy(w, a);
  w.time = seniorAt(a) - 80;
  assert.equal(begin(w, 1, 2), "");
  assert.match(familyPolicy(w, w.animals[1]), /完成/);
  for (let i = 0; i < 2000 && w.animals.length === 2; i++) tick(w);
  const r = load(w);
  assert.equal(r.animals[2]?.parents?.dam, 1);
  assert.ok(r.time > seniorAt(a));
  assert.match(begin(r, 1, 2), /高齡/);
});
test("舊園成年引進日未知不強行老化，拒絕節育與配對衝突", () => {
  const w = demo();
  for (const a of w.animals) delete a.adultSince;
  assert.equal(seniorAt(load(w).animals[0]), Infinity);
  assert.equal(begin(w, 1, 2), "");
  w.animals[1].contraception = true;
  assert.throws(() => load(w));
});
import { founderBalance } from "../src/family.ts";
import { introduce } from "../src/world.ts";
test("血系占比以同物種家譜推算，重載後仍反映新增無親緣個體", () => {
  const w = demo();
  assert.equal(founderBalance(w, "灣鱷").effective, 2);
  assert.equal(begin(w, 1, 2), "");
  for (let i = 0; i < 2000 && w.animals.length === 2; i++) tick(w);
  assert.equal(w.animals.length, 3);
  assert.equal(founderBalance(load(w), "灣鱷").effective, 2);
  const p = w.land.findIndex(
    (l, i) => l.type === "草地" && !w.animals.some((a) => a.p === i),
  );
  introduce(w, p, "灣鱷", false);
  const b = founderBalance(load(w), "灣鱷");
  assert.equal(b.founders, 3);
  assert.equal(b.largest, 0.375);
  assert.ok(b.effective > 2 && b.effective < 3);
});
