import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { Quaternion, Vector3 } from "@babylonjs/core";
import { ease } from "../src/motion.ts";
import { poseRig, transferPose } from "../src/plant.ts";

// Use actual skin joint names, with a controlled translation on each joint.
// Real animation curves and camera playback are checked by tools/transition.mjs.
function rig(asset: string, lod: string) {
  const data = fs.readFileSync("public/" + asset + lod + ".glb");
  const g = JSON.parse(
    data.subarray(20, 20 + data.readUInt32LE(12)).toString(),
  );
  const bones = g.skins[0].joints.map((i: number) => {
    const node = {
      position: Vector3.Zero(),
      rotationQuaternion: Quaternion.Identity(),
    };
    return { name: g.nodes[i].name, getTransformNode: () => node };
  });
  const play = poseRig({ bones });
  const sample = (state, time, action, y) => {
    play(state, time, action, 0, () => {
      for (const b of bones) b.getTransformNode().position.y = y;
    });
    return bones.map((b) => b.getTransformNode().position.y);
  };
  return Object.assign(sample, { bones });
}
test("四足及恐龍到站後立即進食，跨 LOD 保留當前骨位且最終到達新動作", () => {
  for (const family of [
    "bears",
    "elephants",
    "primates",
    "terrapins",
    "hadrosaurs",
    "sauropods",
    "ceratopsians",
    "stegosaurs",
    "ankylosaurs",
    "dromaeosaurs",
  ]) {
    const models = JSON.parse(
      fs.readFileSync("src/" + family + ".json", "utf8"),
    ).species;
    for (const { asset } of Object.values(models)) {
      const state = { action: -1, begin: 0, source: new Map() };
      const near = rig(asset, ""),
        mid = rig(asset, "-mid"),
        far = rig(asset, "-far");
      assert.ok(
        near(state, 0, 0, 1).every((y) => y === 1),
        asset,
      );
      assert.ok(
        near(state, 1, 2, 3).every((y) => y === 1),
        asset,
      );
      transferPose(near, mid);
      assert.ok(
        mid(state, 2, 3, 5).every((y) => y === 1),
        asset,
      );
      transferPose(mid, far);
      assert.ok(
        far(state, 3, 3, 5).every(
          (y) => y > 1 && y < 5 && Math.abs(y - (1 + 4 * ease(1 / 2.6))) < 1e-6,
        ),
        asset,
      );
      assert.ok(
        far(state, 5, 3, 5).every((y) => y === 5),
        asset,
      );
      assert.equal(state.source.size, 0);
    }
  }
});
test("不接管錦鯉既有動作位置", () => {
  const play = rig("koi", "");
  const state = { action: -1, begin: 0, source: new Map() };
  play(state, 0, 0, 1);
  assert.ok(play(state, 1, 1, 3).every((y) => y === 3));
});
