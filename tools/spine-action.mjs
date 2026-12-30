import assert from "node:assert/strict";

// river.py bakes five cycles, with a two-frame gap between starts and ends.
// Compare local rotation deltas so the same checks work with different bone rolls.
export function checkSpineAction(raw, g, tree, family, file) {
  const neck = family === "permian";
  const roles = {
    body: null,
    head: neck ? "cervical" : "body",
    mandible: "head",
    tail1: "body",
    tail2: "tail1",
    tail3: "tail2",
  };
  if (neck) roles.cervical = "body";
  const legs = ["fore1", "fore-1", "hind1", "hind-1"];
  for (const limb of legs) {
    roles[limb] = "body";
    roles[limb + "L"] = limb;
    roles[limb + "Foot"] = limb + "L";
  }
  assert.deepEqual(tree, roles, file + " SpineAction parent roles");
  const a = g.animations.find((x) => x.name === "SpineAction");
  assert.ok(a, file + " SpineAction");
  const base = 28 + raw.readUInt32LE(12);
  function reader(index, width) {
    const acc = g.accessors[index],
      view = g.bufferViews[acc.bufferView];
    assert.ok(
      acc.componentType === 5126 &&
        acc.type === (width === 1 ? "SCALAR" : "VEC4") &&
        acc.count === 249 &&
        !acc.sparse,
      file + " baked track",
    );
    const start = base + (view.byteOffset ?? 0) + (acc.byteOffset ?? 0);
    return (frame, i = 0) =>
      raw.readFloatLE(start + frame * (view.byteStride ?? width * 4) + 4 * i);
  }
  const tracks = new Map();
  for (const c of a.channels) {
    if (c.target.path !== "rotation") continue;
    const name = g.nodes[c.target.node].name;
    assert.ok(
      g.skins[0].joints.includes(c.target.node) && !tracks.has(name),
      file + " rotation " + name,
    );
    const s = a.samplers[c.sampler],
      time = reader(s.input, 1),
      value = reader(s.output, 4);
    const frames = [];
    for (let f = 0; f < 249; f++) {
      assert.ok(
        Math.abs(time(f) - (f + 1) / 24) < 1e-5,
        file + " time " + name,
      );
      const q = [0, 1, 2, 3].map((i) => value(f, i));
      assert.ok(
        Math.abs(Math.hypot(...q) - 1) < 1e-4,
        file + " quaternion " + name,
      );
      frames.push(q);
    }
    tracks.set(name, frames);
  }
  function angle(q, r) {
    const dot = q.reduce((a, v, i) => a + v * r[i], 0);
    return (
      2 *
      Math.acos(
        Math.min(1, Math.abs(dot) / (Math.hypot(...q) * Math.hypot(...r))),
      )
    );
  }
  const cycles = {};
  for (const [i, mode] of ["walk", "swim", "rest", "feed", "drink"].entries()) {
    const start = i * 50;
    const motion = {};
    for (const name of Object.keys(roles)) {
      const track = tracks.get(name);
      assert.ok(track, file + " missing " + name);
      const first = track[start];
      assert.ok(
        angle(first, track[start + 48]) < 0.001,
        file + " loop " + mode + " " + name,
      );
      motion[name] = Math.max(
        ...track.slice(start, start + 49).map((q) => angle(first, q)),
      );
    }
    cycles[mode] = motion;
  }
  for (const n of legs)
    for (const part of [n, n + "L", n + "Foot"])
      assert.ok(cycles.walk[part] > 0.03, file + " frozen gait " + part);
  for (const n of ["tail1", "tail2", "tail3"])
    assert.ok(cycles.swim[n] > 0.15, file + " frozen tail " + n);
  assert.ok(cycles.feed.mandible > 0.1, file + " bite");
  assert.ok(cycles.drink.head > 0.02, file + " drinking");
  if (neck) assert.ok(cycles.drink.cervical > 0.1, file + " neck");
  return { cycles, tracks };
}
