import assert from "node:assert/strict";
import { test } from "node:test";
import { starterSite } from "../src/starterSite.ts";
import { site } from "../src/lessonSite.ts";
import { newPark } from "../src/regions.ts";
import { edit, hire, tick, fresh, toolCost, type World } from "../src/world.ts";
import { begin, progress } from "../src/tutorial.ts";
import { guide } from "../src/guide.ts";
import { decode } from "../src/archive.ts";
const reload = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function build(w: World) {
  begin(w);
  w.training!.page = 1;
  let steps = 0;
  while (!w.animals.length) {
    assert.ok(++steps <= 26);
    if (progress(w)[1]) w.training!.page = 2;
    const before = structuredClone(w);
    const choice = starterSite(w);
    assert.deepEqual(w, before);
    assert.ok(choice.tool, choice.label);
    assert.equal(w.land[choice.p].type, "草地");
    assert.equal(edit(w, choice.p, choice.tool), "");
    assert.equal(before.cash - w.cash, toolCost(choice.tool));
    if (steps === 9) {
      const loaded = reload(w);
      assert.deepEqual(starterSite(loaded), starterSite(w));
      w = loaded;
    }
  }
  assert.equal(starterSite(w).tool, undefined);
  assert.ok(
    guide(w)
      .slice(0, 6)
      .every(([ok]) => ok),
  );
  w.training!.page = 3;
  const feed = site(w);
  assert.equal(feed.tool, "補料");
  assert.equal(edit(w, feed.p, feed.tool!), "");
  assert.ok(progress(w)[3]);
  return reload(w);
}
for (let region = 0; region < 8; region++)
  test("沙盒區 " + region + " 可逐格施工、重載、引進、補給及開園營收", () => {
    for (const seed of [0, 27, 4294967295]) {
      const initial = newPark("沙盒", 0, region, seed);
      const land = structuredClone(initial.land);
      const w = build(initial);
      assert.equal(w.cash, 3940);
      land.forEach((c, p) => {
        if (c.type !== "草地" || c.h) assert.deepEqual(w.land[p], c);
      });
      if (seed === 27) {
        hire(w, true);
        w.open = true;
        for (let i = 0; i < 1300; i++) tick(w);
        assert.ok(w.tickets > 0 && w.views > 0 && w.sales > 0);
        assert.equal(reload(w).animals[0].health, 100);
      }
    }
  });
test("保留入口林木與高差，換側建茶屋、縮短圍欄、重用步道", () => {
  const w = fresh();
  assert.equal(edit(w, 6, "林木"), "");
  assert.equal(edit(w, 34, "升高"), "");
  assert.equal(edit(w, 22, "步道"), "");
  assert.equal(starterSite(w).p, 8);
  const before = w.cash;
  const built = build(w);
  assert.equal(built.land[6].type, "林木");
  assert.equal(built.land[34].h, 1);
  assert.equal(before - built.cash, 1935 - toolCost("步道") + toolCost("補料"));
});
test("無法完工先提示，保留既有設施及現金，補足經費後能恢復", () => {
  const w = fresh();
  w.cash = 1934;
  const before = structuredClone(w);
  assert.match(starterSite(w).label, /1935/);
  assert.deepEqual(w, before);
  w.cash++;
  assert.equal(starterSite(w).tool, "茶屋");
  edit(w, 37, "林木");
  const blocked = structuredClone(w);
  assert.equal(starterSite(w).tool, undefined);
  assert.deepEqual(w, blocked);
});
