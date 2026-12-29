// Expand CC0 animation-only GLBs into a single Blender-readable rig.
import fs from "node:fs";
import assert from "node:assert/strict";
import { MeshoptDecoder } from "meshoptimizer";
await MeshoptDecoder.ready;
export function library(folder, names, jointCount, target) {
  function read(name) {
    const raw = fs.readFileSync("tools/" + folder + "/" + name + ".glb");
    assert.equal(raw.readUInt32LE(), 0x46546c67);
    assert.equal(raw.readUInt32LE(8), raw.length);
    const end = 20 + raw.readUInt32LE(12);
    return [JSON.parse(raw.subarray(20, end)), raw.subarray(end + 8)];
  }
  const [rig, bind] = read("skeleton");
  const chunks = [bind];
  rig.animations = [];
  let offset = bind.length;
  for (const name of names) {
    const [g, raw] = read(name);
    assert.deepEqual(g.nodes, rig.nodes);
    assert.deepEqual(g.skins[0].joints, rig.skins[0].joints);
    const view = rig.bufferViews.length,
      index = rig.accessors.length;
    for (const v of g.bufferViews) {
      const z = v.extensions.EXT_meshopt_compression;
      assert.equal(v.byteLength, z.count * z.byteStride);
      const buf = Buffer.alloc((v.byteLength + 3) & ~3);
      MeshoptDecoder.decodeGltfBuffer(
        buf,
        z.count,
        z.byteStride,
        raw.subarray(z.byteOffset, z.byteOffset + z.byteLength),
        z.mode,
        z.filter,
      );
      chunks.push(buf);
      rig.bufferViews.push({
        buffer: 0,
        byteOffset: offset,
        byteLength: v.byteLength,
      });
      offset += buf.length;
    }
    for (const a of g.accessors)
      rig.accessors.push({ ...a, bufferView: a.bufferView + view });
    const clip = g.animations[0];
    for (const s of clip.samplers) {
      s.input += index;
      s.output += index;
    }
    assert.equal(
      new Set(clip.channels.map((c) => c.target.node)).size,
      jointCount,
    );
    assert.equal(rig.skins[0].joints.length, jointCount);
    rig.animations.push({ ...clip, name });
  }
  rig.buffers = [{ byteLength: offset }];
  const data = Buffer.from(JSON.stringify(rig));
  const json = Buffer.alloc((data.length + 3) & ~3, 32);
  data.copy(json);
  const header = Buffer.alloc(20),
    binary = Buffer.alloc(8);
  [0x46546c67, 2, 28 + json.length + offset, json.length, 0x4e4f534a].forEach(
    (x, i) => header.writeUInt32LE(x, i * 4),
  );
  binary.writeUInt32LE(offset);
  binary.writeUInt32LE(0x004e4942, 4);
  fs.mkdirSync("generated", { recursive: true });
  fs.writeFileSync(
    "generated/" + target + ".glb",
    Buffer.concat([header, json, binary, ...chunks]),
  );
}
