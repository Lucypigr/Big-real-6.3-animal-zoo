import { test } from "node:test";
import assert from "node:assert/strict";
import { pelletBatch } from "../src/surfaceFeed.ts";
import { ventralPhase } from "../src/ventral.ts";

test("腹側雙次吸餌在張口時分批收束，回放不殘留上次位置", () => {
  const batch = pelletBatch([0, -1, 0, 0, 1, 0], [0, 1]);
  const initial = batch.update(8, true).slice();
  for (let i = 0; i <= 140; i++) {
    const t = i / 4,
      a = batch.update(t, true);
    for (let j = 0; j < 12; j++) {
      const k = j * 6;
      assert.ok(a[k + 4] <= 0);
      assert.equal(
        a[k + 1] < a[k + 4],
        t < 12 + Math.floor(j / 6) * 10 + (j % 6) * 0.4,
      );
    }
  }
  assert.deepEqual(batch.update(8, true), initial);
});
test("兩次吸餌各自對應下顎開啟峰值", () => {
  for (const t of [12, 22]) {
    const gain = (tick: number) => Math.sin(4 * Math.PI * ventralPhase(tick));
    assert.ok(gain(t) > 0.9999 && gain(t + 5) < -0.9999);
  }
});
