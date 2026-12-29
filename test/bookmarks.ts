import { test } from "node:test";
import assert from "node:assert/strict";
import { readShot } from "../src/bookmarks.ts";
test("鏡頭拒絕非數值、破損 JSON、無限數與超出相機限制的舊設定", () => {
  const s = { x: -4, y: 1, z: 7, radius: 76, alpha: -1.85, beta: 0.08, fov: 1 };
  assert.deepEqual(readShot(JSON.stringify(s)), s);
  for (const raw of [null, "{", "[]", JSON.stringify(s).replace("76", "1e999")])
    assert.equal(readShot(raw), undefined);
  for (const diff of [
    { x: 61 },
    { beta: 1.5 },
    { alpha: "0" },
    { fov: 0 },
    { radius: 1.9 },
    { radius: 77 },
  ])
    assert.equal(readShot(JSON.stringify({ ...s, ...diff })), undefined);
});
