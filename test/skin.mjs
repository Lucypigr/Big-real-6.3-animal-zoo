import { checkSkin } from "../tools/skin-check.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const file = "public/koi-far.glb",
  raw = fs.readFileSync(file);
const start = 28 + raw.readUInt32LE(12),
  g = JSON.parse(raw.subarray(20, start - 8));
for (const [field, value] of [
  ["NORMAL", 0],
  ["JOINTS_0", 255],
  ["WEIGHTS_0", 0.125],
  ["POSITION", NaN],
]) {
  test("拒絕受損 GLB " + field, () => {
    const buf = Buffer.from(raw),
      a = g.accessors[g.meshes[0].primitives[0].attributes[field]];
    const base =
      start +
      (g.bufferViews[a.bufferView].byteOffset ?? 0) +
      (a.byteOffset ?? 0);
    if (field === "JOINTS_0") buf.writeUInt8(value, base);
    else
      for (let i = 0; i < (field === "WEIGHTS_0" ? 4 : 3); i++)
        buf.writeFloatLE(value, base + i * 4);
    assert.throws(
      () => checkSkin(buf, g, file),
      new RegExp(field + " .*vertex 0"),
    );
  });
}
