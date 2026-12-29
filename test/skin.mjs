import { createHash } from "node:crypto";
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

import os from "node:os";
import path from "node:path";
import { inspectBatch } from "../tools/lint.mjs";
test("量產一次列出跨骨架及同種不同 LOD 的錯誤，不輸出殘缺清單", () => {
  const stage = fs.mkdtempSync(path.join(os.tmpdir(), "era-check-"));
  try {
    const bad = ["river.glb", "river-mid.glb", "koi-far.glb", "kite-mid.glb"];
    for (const file of fs
      .readdirSync("public")
      .filter((f) => f.endsWith(".glb"))) {
      const to = path.join(stage, file);
      if (bad.includes(file)) fs.writeFileSync(to, "invalid");
      else fs.copyFileSync(path.join("public", file), to);
    }
    const { failures, models } = inspectBatch(stage);
    assert.equal(models, null);
    const lines = failures.map((line) => line.split(" — ")[0]);
    assert.deepEqual(lines.sort(), bad.sort());
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
  }
});

test("馬科腹部誤綁腿骨，即使權重總和正常也要攔截", () => {
  for (const lod of ["", "-mid", "-far"]) {
    const file = "public/takhi" + lod + ".glb";
    const raw = fs.readFileSync(file);
    const g = JSON.parse(raw.subarray(20, 20 + raw.readUInt32LE(12)));
    checkSkin(raw, g, file);
    // Simulate assigning the barrel to a limb without changing the weight buffer.
    g.nodes.find((n) => n.name === "spine_2").name = "front_leg_upper_l";
    assert.throws(() => checkSkin(raw, g, file), /Equid barrel/);
  }
});

test("鮭科三段模型的眼位和口裂必須符合該物種設定", () => {
  const profiles = JSON.parse(fs.readFileSync("src/salmonids.json", "utf8"));
  for (const p of Object.values(profiles))
    for (const level of ["", "-mid", "-far"]) {
      const file = "public/" + p.asset + level + ".glb";
      const raw = fs.readFileSync(file);
      const g = JSON.parse(raw.subarray(20, 20 + raw.readUInt32LE(12)));
      checkSkin(raw, g, file, p);
      const wrong = structuredClone(p);
      wrong.cranium.eye += 0.007;
      assert.throws(() => checkSkin(raw, g, file, wrong), /pupil/);
      wrong.cranium.eye = p.cranium.eye;
      wrong.cranium.gape += 0.009;
      assert.throws(() => checkSkin(raw, g, file, wrong), /jaw pivot/);
    }
});

test("Leafy Grass 地表基色及 OpenGL 法線符合來源檔案", () => {
  for (const [file, hash] of [
    [
      "grass_leaf.jpg",
      "cfa40bc9d9417d1852db8753a8d5917f110c40101179f63543c382e39bc05e4a",
    ],
    [
      "grass_leaf-n.jpg",
      "832328216adc0a7e1f70a31d5ee48c9ab7f2152d83816122736cf42ac4b2ebd6",
    ],
  ]) {
    assert.equal(
      createHash("sha256")
        .update(fs.readFileSync("public/" + file))
        .digest("hex"),
      hash,
      file,
    );
  }
});
