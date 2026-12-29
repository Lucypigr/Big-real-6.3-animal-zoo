import fs from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
const stock = JSON.parse(fs.readFileSync("src/salmonids.json", "utf8"));
const extra = Object.values(stock);
function inspect(file) {
  const p = extra.find((e) => file.split(/[.-]/)[0] === e.asset);
  const dir = (p && process.env.ASSET_STAGE) || "public";
  const raw = fs.readFileSync(dir + "/" + file);
  assert.equal(raw.readUInt32LE(), 0x46546c67);
  assert.equal(raw.readUInt32LE(8), raw.length);
  const g = JSON.parse(raw.subarray(20, 20 + raw.readUInt32LE(12)));
  const bones = g.skins[0].joints.map((j) => g.nodes[j].name);
  const clips = g.animations.map((anim) => anim.name);
  assert.ok(clips.length);
  const fish = !!p || file.startsWith("koi");
  assert.equal(bones.length, fish ? 11 : 18);
  if (fish) {
    for (const joint of [
      "head",
      "jaw",
      "caudal",
      "fan",
      "pectoral-1",
      "pectoral1",
    ])
      assert.ok(bones.includes(joint));
  } else assert.ok(bones.includes("mandible"));
  const primitive = g.meshes[0].primitives[0];
  for (const attr of ["POSITION", "NORMAL", "COLOR_0", "JOINTS_0", "WEIGHTS_0"])
    assert.ok(Number.isInteger(primitive.attributes[attr]));
  const pos = g.accessors[primitive.attributes.POSITION];
  assert.ok(
    Math.abs(pos.max[0] - pos.min[0] - (p?.length ?? (fish ? 0.79 : 4))) < 0.15,
  );
  const near = !file.endsWith("-far.glb");
  const mat = g.materials[primitive.material];
  if (near) {
    assert.ok(Number.isInteger(primitive.attributes.TEXCOORD_0));
    for (const slot of [
      ...(p ? [mat.pbrMetallicRoughness.baseColorTexture] : []),
      mat.normalTexture,
      mat.pbrMetallicRoughness.metallicRoughnessTexture,
    ]) {
      const image = g.images[g.textures[slot.index].source];
      assert.ok(g.bufferViews[image.bufferView].byteLength > 0);
    }
  }
  if (!fish)
    for (const limb of ["fore1", "fore-1", "hind1", "hind-1"])
      assert.ok(bones.includes(limb + "Foot"));
  const triangles = g.accessors[primitive.indices].count / 3;
  return {
    file,
    sha256: createHash("sha256").update(raw).digest("hex"),
    size: raw.length,
    triangles,
    bones,
    clips,
  };
}
const models = [];
for (const name of ["river", "sail", "koi", ...extra.map((e) => e.asset)]) {
  const all = [name + ".glb", name + "-mid.glb", name + "-far.glb"].map(
    inspect,
  );
  models.push(...all);
  assert.deepEqual(all[0].bones, all[1].bones);
  assert.deepEqual(all[0].clips, all[1].clips);
  assert.deepEqual(all[0].bones, all[2].bones);
  assert.deepEqual(all[0].clips, all[2].clips);
  assert.ok(all[1].triangles < all[0].triangles * 0.6);
  assert.ok(all[2].triangles < all[0].triangles / 4);
}
console.log(JSON.stringify(models, null, 2));
