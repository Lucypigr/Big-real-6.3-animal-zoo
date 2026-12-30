import assert from "node:assert/strict";
import {
  NullEngine,
  Scene,
  TransformNode,
  Vector3 as V,
} from "@babylonjs/core";
import { visitors } from "../src/visitor.ts";
import { circuitView } from "../src/circuitView.ts";
const engine = new NullEngine();
for (const id of [-1, -19]) {
  const scene = new Scene(engine),
    build = visitors(scene, false),
    draw = circuitView(scene, false);
  let count = 0,
    worst = 0;
  for (const lod of [0, 1, 2]) {
    const root = new TransformNode("actor", scene);
    const pose = build(root, id, lod === 0, lod === 2);
    const arms = root.getChildMeshes().filter((m) => m.name === "visitor-arm");
    assert.equal(arms.length, 2);
    for (let i = 0; i < 32; i++) {
      root.position.set(3, 0.4, -2);
      root.rotation.y = (i * Math.PI) / 16;
      pose(
        i / 16,
        i < 24,
        false,
        i < 24 ? 0 : (i - 24) / 7,
        0,
        false,
        false,
        undefined,
        false,
        true,
      );
      draw(
        id === -1 ? { cart: { trips: 1, load: 2 } } : null,
        root,
        undefined,
        id === -19 ? 5 : undefined,
      );
      const cart = scene.getMeshByName("園務巡迴車");
      const local = cart.computeWorldMatrix(true).clone().invert();
      for (const arm of arms) {
        const hand = V.TransformCoordinates(
          V.TransformCoordinates(
            new V(0, -0.697, 0.088),
            arm.computeWorldMatrix(true),
          ),
          local,
        );
        const error = Math.hypot(hand.y - 0.98, hand.z + 0.25);
        worst = Math.max(worst, error);
        assert.ok(
          Math.abs(hand.x) < 0.345 && error < 0.0375,
          JSON.stringify({ id, lod, i, hand, error }),
        );
        count++;
      }
    }
    root.dispose();
  }
  console.log({ id, count, worst });
  scene.dispose();
}
engine.dispose();
