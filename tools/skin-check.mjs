import { neutralSample, neutralUV } from "../src/atlas.ts";
import assert from "node:assert/strict";

// Packed or interleaved accessors in our Blender GLB export profile.
// Check the actual bytes, not just the metadata declared by the exporter.
export function checkSkin(raw, g, file, profile) {
  const binary = 28 + raw.readUInt32LE(12);
  assert.equal(raw.readUInt32LE(binary - 4), 0x004e4942, file);
  const joints = g.skins[0].joints.length;
  const names = g.skins[0].joints.map((id) => g.nodes[id].name);
  const avian = names.includes("wing_tip_R");
  let neutral = 0,
    tips = 0;
  const fox = names.includes("front_leg_tip_l");
  const equid = names.includes("front_leg_leaf_l");
  const fish = names.includes("fan") && names.includes("thorax");
  const sample = avian
    ? neutralUV.plumage
    : equid || fox
      ? neutralUV.equid
      : fish
        ? neutralUV.fish
        : null;
  const muzzle = Array.isArray(profile?.muzzle) ? profile.muzzle : undefined;
  const archWidths = [0,0,0,0];
  const face = profile?.cranium;
  const scale = face ? profile.length / 0.789 : 1;
  const pupils = new Set();
  const margins = new Set();
  let total = 0;
  for (const mesh of g.meshes)
    for (const { attributes } of mesh.primitives) {
      const count = g.accessors[attributes.POSITION].count;
      assert.ok(Number.isSafeInteger(count) && count > 0, file);
      const field = (name, lanes) => {
        const a = g.accessors[attributes[name]];
        assert.ok(a && !a.sparse && !a.normalized, file + " " + name);
        assert.equal(a.type, "VEC" + lanes, file + " " + name);
        assert.equal(a.count, count, file + " " + name);
        const view = g.bufferViews[a.bufferView],
          offset = a.byteOffset ?? 0;
        const index = name === "JOINTS_0";
        assert.ok(
          index
            ? [5121, 5123].includes(a.componentType)
            : a.componentType === 5126,
          file + " " + name,
        );
        const bytes = index ? (a.componentType === 5121 ? 1 : 2) : 4;
        const stride = view.byteStride ?? bytes * lanes;
        assert.equal(view.buffer, 0);
        assert.ok(
          offset >= 0 &&
            stride >= bytes * lanes &&
            offset + stride * (count - 1) + bytes * lanes <= view.byteLength,
          file + " " + name,
        );
        const base = binary + (view.byteOffset ?? 0) + offset;
        return (v, k) => {
          const at = base + v * stride + k * bytes;
          return index ? raw.readUIntLE(at, bytes) : raw.readFloatLE(at);
        };
      };
      const position = field("POSITION", 3),
        normal = field("NORMAL", 3),
        joint = field("JOINTS_0", 4),
        weight = field("WEIGHTS_0", 4);
      const uv = sample ? field("TEXCOORD_0", 2) : null;
      const fail = (name, v) => {
        throw Error(file + " " + mesh.name + " " + name + " vertex " + v);
      };
      for (let v = 0; v < count; v++) {
        if (muzzle) {
          const section = [1.14,1.42,1.55,1.61].findIndex(x=>Math.abs(position(v,0)-x)<1e-5);
          if(section>=0) archWidths[section]=Math.max(archWidths[section],Math.abs(position(v,2)));
        }
        if (uv) {
          const s = uv(v, 0),
            t = uv(v, 1);
          // Horse and fox fur tiles beyond 0..1. Fish and feather atlases do not.
          if (!Number.isFinite(s) || !Number.isFinite(t))
            fail("nonfinite UV", v);
          if (!equid && !fox && !(s >= 0 && s <= 1 && t >= 0 && t <= 1))
            fail(avian ? "Avian UV" : "Fish UV", v);
          if (neutralSample(sample, s, t)) neutral++;
          if (avian && s > 0.501 && t < 0.01) tips++;
        }
        // The tiny inner rings of both corneas must follow the head, not the jaw.
        if (
          face &&
          Math.hypot(
            position(v, 0) / scale - face.eye,
            position(v, 1) / scale - face.height,
          ) <
            face.radius * 0.002
        ) {
          assert.ok(
            names[joint(v, 0)] === "head" && weight(v, 0) > 0.999,
            file + " pupil binding",
          );
          pupils.add(Math.sign(position(v, 2)));
        }
        let length2 = 0,
          sum = 0;
        for (let k = 0; k < 3; k++) {
          if (!Number.isFinite(position(v, k))) fail("POSITION", v);
          length2 += normal(v, k) ** 2;
        }
        if (!(Math.abs(length2 - 1) < 0.002)) fail("NORMAL", v);
        for (let k = 0; k < 4; k++) {
          if (joint(v, k) >= joints) fail("JOINTS_0", v);
          const w = weight(v, k);
          if (!(w >= 0 && w <= 1)) fail("WEIGHTS_0", v);
          if (w > 0 && names[joint(v, k)].startsWith("operculum")) {
            const side = names[joint(v, k)] === "operculum1" ? 1 : -1;
            // Blender +Y maps to glTF -Z. Neither hinge may bind
            // the opposite cheek or the hard rim of the eye.
            if (
              position(v, 2) * side >= 0 ||
              position(v, 0) / scale >=
                (face ? face.eye - face.radius * 1.8 : 0.247)
            )
              fail("operculum side", v);
            if (w > 0.55) margins.add(side);
          }
          // A valid unit sum can still pull the low belly into the knee.
          if (
            equid &&
            w > 0 &&
            Math.abs(position(v, 0)) < 0.205 &&
            position(v, 1) < 0.78 &&
            names[joint(v, k)].includes("_leg_")
          )
            fail("Equid barrel", v);
          sum += w;
        }
        if (Math.abs(sum - 1) > 0.0001) fail("WEIGHTS_0 sum", v);
      }
      total += count;
    }
  if (names.includes("jaw"))
    assert.ok(margins.size === 2, file + " missing opercular margins");
  if (face) {
    assert.ok(pupils.has(-1) && pupils.has(1), file + " missing pupil centres");
    const jaw = g.nodes[g.skins[0].joints[names.indexOf("jaw")]];
    assert.ok(
      Math.abs(jaw.translation[1] / scale + 0.18 - face.gape) < 0.00001,
      file + " jaw pivot",
    );
  }
  if (avian)
    assert.ok(
      neutral > 100 && tips > 50,
      file + " missing neutral or distal vane UV",
    );
  if (equid || fox || fish)
    assert.ok(
      neutral > 300 && total - neutral > 300,
      file + " missing neutral or coat UV",
    );
  if (muzzle) {
    // Lip tilt and the finite radial sampling of the coarsest mesh move the
    // widest vertex slightly inward relative to the nominal section radius.
    for (const [i,width] of archWidths.entries())
      assert.ok(Math.abs(width-muzzle[i])<.014,file+" muzzle section "+i+" "+width);
  }
  return total;
}
