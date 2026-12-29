import { test } from "node:test";
import assert from "node:assert/strict";
import { NullEngine, Scene, TransformNode } from "@babylonjs/core";
import { visitors } from "../src/visitor.ts";
import { pedestrianLevel } from "../src/detail.ts";

test("視角和實際解析度決定遠景切換，縮放臨界點保留緩衝", () => {
  assert.equal(pedestrianLevel(18, undefined, 400), "");
  assert.equal(pedestrianLevel(16, "-mid", 400), "-mid");
  assert.equal(pedestrianLevel(15, "-mid", 400), "");
  assert.equal(pedestrianLevel(40, "-mid", 800), "-mid");
  assert.equal(pedestrianLevel(40, "-far", 800), "-far");
  assert.equal(pedestrianLevel(40, "-mid", 500), "-far");
  assert.equal(pedestrianLevel(40, "-far", 1000), "-mid");
});
test("遠景四款遊客服裝保留所有動態關節、雨衣和座位互動", () => {
  const engine = new NullEngine();
  try {
    const scene = new Scene(engine);
    const build = visitors(scene, true);
    for (let id = 1; id <= 4; id++) {
      const main = new TransformNode("main", scene);
      const far = new TransformNode("far", scene);
      const poses = [build(main, id, false), build(far, id, false, true)];
      const faces = (root: TransformNode) =>
        root
          .getChildMeshes()
          .reduce((sum, m) => sum + m.getTotalIndices() / 3, 0);
      assert.ok(faces(far) < faces(main) * 0.55);
      for (const seated of [false, true])
        for (const wet of [true, false]) {
          for (const pose of poses) pose(0.375, true, false, 0, 1, wet, seated);
          const state = (root: TransformNode) =>
            root
              .getChildMeshes()
              .map((m) => [
                m.name,
                m.isEnabled(),
                ...m.computeWorldMatrix(true).m,
              ]);
          assert.deepEqual(state(far), state(main));
          assert.equal(
            far
              .getChildMeshes()
              .find((m) => m.name === "visitor-slicker")!
              .isEnabled(),
            wet,
          );
        }
      main.dispose();
      far.dispose();
      assert.ok(scene.meshes.every((m) => !m.isVisible));
    }
  } finally {
    engine.dispose();
  }
});
