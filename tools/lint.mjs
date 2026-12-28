import fs from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
function inspect(file) {
  const raw = fs.readFileSync("public/" + file);
  assert.equal(raw.readUInt32LE(), 0x46546c67);
  assert.equal(raw.readUInt32LE(8), raw.length);
  const g = JSON.parse(raw.subarray(20, 20 + raw.readUInt32LE(12)));
  const bones = g.skins[0].joints.map((j) => g.nodes[j].name);
  const clips = g.animations.map((anim) => anim.name);
  assert.ok(clips.length);
  assert.equal(bones.length, 17);
  const primitive = g.meshes[0].primitives[0];
  for (const attr of ["POSITION", "NORMAL", "COLOR_0", "JOINTS_0", "WEIGHTS_0"])
    assert.ok(Number.isInteger(primitive.attributes[attr]));
  const pos = g.accessors[primitive.attributes.POSITION];
  assert.ok(Math.abs(pos.max[0] - pos.min[0] - 4) < 0.15);
  const near = !file.endsWith("-far.glb");
  const mat = g.materials[primitive.material];
  if (near) {
    assert.ok(Number.isInteger(primitive.attributes.TEXCOORD_0));
    for (const slot of [
      mat.normalTexture,
      mat.pbrMetallicRoughness.metallicRoughnessTexture,
    ]) {
      const image = g.images[g.textures[slot.index].source];
      assert.ok(g.bufferViews[image.bufferView].byteLength > 0);
    }
  }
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
for (const name of ["river", "sail"]) {
  const all = [name + ".glb", name + "-far.glb"].map(inspect);
  models.push(...all);
  assert.deepEqual(all[0].bones, all[1].bones);
  assert.deepEqual(all[0].clips, all[1].clips);
  assert.ok(all[1].triangles < all[0].triangles / 4);
}
console.log(JSON.stringify(models, null, 2));
