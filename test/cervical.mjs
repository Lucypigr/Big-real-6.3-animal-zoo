import { NullEngine, Scene, LoadAssetContainerAsync } from "@babylonjs/core";
import "@babylonjs/loaders/glTF/index.js";
import fs from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { bindCervical } from "../src/cervical.ts";
import { sauropodModels } from "../src/sauropods.ts";
import { ease } from "../src/motion.ts";
import { restTicks } from "../src/encounters.ts";
import { aimHead } from "../src/feeding.ts";

test("三種蜥腳類三階骨架，放鬆時沉頸、腳掌穩定、抬頭回正、左右視線一致", async () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  try {
    for (const [species, { asset }] of Object.entries(sauropodModels)) {
      for (const suffix of ["", "-mid", "-far"]) {
        const file = asset + suffix;
        const pack = await LoadAssetContainerAsync(
          new Uint8Array(fs.readFileSync("public/" + file + ".glb")),
          scene,
          { pluginExtension: ".glb" },
        );
        const model = pack.instantiateModelsToScene(),
          rig = model.skeletons[0],
          clip = model.animationGroups[0];
        clip.start(true).pause();
        const apply = bindCervical(rig, species);
        const sample = () => clip.goToFrame((clip.to * 125) / 249);
        const node = (name) =>
          rig.bones.find((b) => b.name === name).getTransformNode();
        const matrix = (name) => node(name).computeWorldMatrix(true).clone();
        const head = () => matrix("head").getTranslation();
        const feet = () =>
          rig.bones
            .filter((b) => b.name.endsWith("Foot"))
            .map((b) => matrix(b.name).asArray());
        sample();
        const start = head(),
          base = feet();
        assert.equal(base.length, 4);
        apply(0, 0, 1, 0);
        const low = head();

        assert.ok(start.y - low.y > 0.55 && low.y > 1.65, file);
        assert.deepEqual(feet(), base);
        sample();
        apply(0, 0, 1, 0);
        assert.ok(head().subtract(low).length() < 1e-5, file + " drift");
        sample();
        apply(0, 0, 0, 0);
        assert.ok(head().subtract(start).length() < 1e-5, file + " reset");
        // Track the whole gesture in reverse order as well. Reloading a park
        // at an arbitrary point in the breath must reproduce the same pose.
        const path = [];
        const restAt = (t) => {
          sample();
          apply(
            0,
            0,
            ease(t / 12) * ease((restTicks - t) / 12),
            Math.sin((t * Math.PI) / 14),
          );
          return head();
        };
        for (let i = 0; i <= restTicks; i++) {
          const next = restAt(i);
          if (i)
            assert.ok(
              next.subtract(path[i - 1]).length() < 0.23,
              file + " sudden step " + i,
            );
          assert.ok(next.y > 1.65);
          path.push(next);
        }
        assert.ok(
          path[21].subtract(path[35]).length() > 0.015,
          file + " breathing",
        );
        for (let i = restTicks; i >= 0; i--)
          assert.ok(
            restAt(i).subtract(path[i]).length() < 1e-5,
            file + " seek " + i,
          );
        for (const [pitch, turn] of [
          [0, -0.32],
          [0, 0.32],
          [-0.128, 0],
          [0.128, 0],
        ]) {
          sample();
          aimHead(rig, 0, pitch, turn);
          const expected = matrix("head");
          sample();
          apply(pitch, turn, 0, 0);
          const actual = matrix("head");
          const diff = Math.hypot(
            ...actual
              .asArray()
              .slice(0, 12)
              .map((v, i) => v - expected.m[i]),
          );
          assert.ok(diff < 0.05, file + " gaze " + diff);
          assert.ok(head().subtract(start).length() > 0.08);
          if (pitch)
            assert.ok(
              pitch * (head().y - start.y) > 0,
              file + " vertical gaze",
            );
        }
        model.dispose();
        pack.dispose();
      }
    }
  } finally {
    scene.dispose();
    engine.dispose();
  }
});
