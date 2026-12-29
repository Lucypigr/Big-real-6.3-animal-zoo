import { test } from "node:test";
import assert from "node:assert/strict";
import { Benchmark } from "../src/benchmark.ts";
const s = {
  sim: 4,
  draw: 8,
  triangles: 5600,
  animals: 20,
  guests: 200,
  tick: 7,
  radius: 10,
};
test("暖機排除、第一幀起算、長幀保留、CPU 對齊上一幀", () => {
  const run = new Benchmark(500, 60);
  assert.equal(run.frame(5499, s), undefined);
  for (let i = 0; i < 100; i++)
    assert.equal(run.frame(6000 + i * 10, s), undefined);
  assert.equal(run.frame(6990, s), undefined);
  const final = run.frame(66001, { ...s, sim: 9999, draw: 123, tick: 607 });
  assert.ok(final);
  assert.equal(final.frames, 100);
  assert.equal(final.max, 59011);
  assert.equal(final.elapsedMs, 60001);
  assert.equal(final.over50, 1);
  assert.equal(final.p95, 10);
  assert.equal(final.meanSimulationMs, 4);
  assert.equal(final.meanDrawSubmissionMs, 8);
  assert.equal(final.end.tick, 607);
});
test("15 分鐘每秒 125 幀超過六萬筆仍持續收集", () => {
  const run = new Benchmark(0, 900);
  for (let i = 0; i < 900000; i += 8)
    assert.equal(run.frame(5000 + i, s), undefined);
  const final = run.frame(905000, s);
  assert.ok(final);
  assert.equal(final.frames, 112500);
  assert.equal(final.minutes.length, 15);
  assert.equal(final.fps, 125);
  assert.equal(final.p95, 8);
});
