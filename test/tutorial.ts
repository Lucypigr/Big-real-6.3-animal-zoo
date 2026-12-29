import { test } from "node:test";
import assert from "node:assert/strict";
import { begin, advancePage, practice, progress } from "../src/tutorial.ts";
import { fresh, tick, hire, edit, type World } from "../src/world.ts";
import { expand, foxDens } from "../src/blueprint.ts";
import { begin as breed } from "../src/family.ts";
import { commission, nextTask, establish, reserve } from "../src/institute.ts";
import { startWatch, alarm } from "../src/safety.ts";
import { decode } from "../src/archive.ts";
const reload = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
test("實習跳課不授予完成，損壞進度不可載入", () => {
  const w = fresh();
  begin(w);
  assert.equal(advancePage(w), false);
  assert.equal(advancePage(w, true), true);
  assert.deepEqual(reload(w).training?.skipped, [0]);
  assert.ok(!progress(w).some(Boolean));
  w.training!.page = 10;
  assert.throws(() => reload(w));
});
test("空地 → 繁育、檢疫、營收、保育與救援，清除前不通過", () => {
  const a = fresh();
  begin(a);
  const w = expand(a, 0, false, foxDens).world!;
  assert.equal(
    edit(
      w,
      w.land.findIndex((c) => c.type === "茶屋"),
      "補料",
    ),
    "",
  );
  assert.equal(progress(w)[3], false);
  assert.equal(
    edit(
      w,
      w.land.findIndex((c) => c.type === "食臺"),
      "補料",
    ),
    "",
  );
  hire(w, true);
  w.open = true;
  assert.equal(breed(w, 1, 2), "");
  for (let i = 0; i < 1700; i++) tick(w);
  assert.equal(establish(w), "");
  while (nextTask(w, "赤狐")) {
    assert.equal(commission(w, "赤狐", nextTask(w, "赤狐")!), "");
    while (w.institute!.current!.due) tick(w);
  }
  assert.equal(reserve(w, "放歸"), "");
  assert.equal(startWatch(w), "");
  assert.equal(alarm(w), "");
  assert.equal(progress(w)[9], false);
  for (let i = 0; i < 1500 && w.watch!.incident; i++) tick(w);
  assert.deepEqual(progress(reload(w)), [
    false,
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    true,
  ]);
});
test("實習捷徑依現金調整，導覽和讀檔不代替完成", () => {
  const w = fresh();
  begin(w);
  w.training!.page = 1;
  assert.equal(practice(w)[1], "狐園");
  w.training!.page = 4;
  assert.equal(practice(reload(w))[1], "圖鑑");
  w.cash = 479;
  assert.equal(practice(w)[1], "營運");
  w.cash++;
  assert.equal(practice(w)[1], "圖鑑");
  assert.equal(progress(w)[4], false);
  assert.equal(advancePage(w), false);
});
