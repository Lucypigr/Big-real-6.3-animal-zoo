import assert from "node:assert/strict";
import { test } from "node:test";
import { demo, tick, type World, type Species } from "../src/world.ts";
import {
  commission,
  establish,
  exhibit,
  nextTask,
  reserve,
  supplies,
} from "../src/institute.ts";
import { decode } from "../src/archive.ts";
import { acceptLetter, progress, reply } from "../src/letters.ts";
const reload = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function advance(w: World, done: () => boolean) {
  for (let i = 0; i < 2500 && !done(); i++) tick(w);
  assert.ok(done());
}
function start(n: Species) {
  const w = demo(n);
  assert.equal(establish(w), "");
  assert.ok(acceptLetter(w, 0));
  assert.equal(w.institute!.letters, undefined);
  assert.equal(exhibit(w, n), "");
  advance(w, () => w.institute!.cases.some((c) => c.lessons > 0));
  return w;
}
for (const modern of [true, false])
  test(modern ? "河谷小學與溪口野放" : "岩層工作室與山麓保護區", () => {
    let w = start(modern ? "赤狐" : "基龍");
    const i = modern ? 0 : 1;
    assert.ok(acceptLetter(w, 2));
    assert.equal(acceptLetter(w, i), "");
    assert.equal(progress(w)?.done, 0);
    assert.ok(reply(w));
    assert.ok(acceptLetter(w, 1 - i));
    advance(w, () => progress(w)!.done === progress(w)!.path.need);
    w = reload(w);
    const points = w.institute!.points;
    assert.equal(reply(w), "");
    assert.ok(reply(w));
    assert.equal(w.institute!.points, points + 2);
    assert.equal(acceptLetter(w, i + 2), "");
    const species = modern ? "赤狐" : "切齒龍";
    for (let k = 0; k < 12; k++) {
      const task = nextTask(w, species);
      if (!task) break;
      if (!w.institute!.materials) assert.equal(supplies(w), "");
      assert.equal(commission(w, species, task), "");
      advance(w, () => !w.institute!.current!.due);
    }
    assert.ok(reply(w));
    assert.equal(reserve(w, modern ? "放歸" : "保護區"), "");
    const before = w.institute!.points;
    assert.equal(reply(w), "");
    assert.equal(w.institute!.points, before + (modern ? 3 : 4));
    assert.deepEqual(reload(w), w);
    assert.ok(acceptLetter(w, 2));
    w.institute!.letters!.history[0].choice = 9;
    assert.throws(() => reload(w));
  });
test("過期與重選不沿用舊解說，拒收偽造進度", () => {
  let w = start("灣鱷");
  assert.equal(acceptLetter(w, 1), "");
  advance(w, () => progress(w)!.left < 0);
  w = reload(w);
  assert.match(reply(w), /錯過/);
  assert.equal(acceptLetter(w, 0), "");
  assert.equal(progress(w)!.done, 0);
  const job = w.institute!.letters!.active!;
  job.baseline = -1;
  assert.throws(() => reload(w));
});
