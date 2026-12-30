import { test } from "node:test";
import assert from "node:assert/strict";
import { bovids } from "../src/bovids.ts";
import { deerSize, pasture } from "../src/equids.ts";
import {
  catalog,
  demo,
  edit,
  tick,
  fresh,
  N,
  type World,
} from "../src/world.ts";
import { decode } from "../src/archive.ts";
import { care } from "../src/care.ts";
import { begin, cancel, familySpace, sex, incubation } from "../src/family.ts";
import { growth } from "../src/growth.ts";
import { plate } from "../src/fieldGuide.ts";
import { pigmentLabel } from "../src/pigment.ts";
import {
  commission,
  establish,
  nextTask,
  reserve,
  supplies,
  projects,
  extinct,
} from "../src/institute.ts";
import { receive } from "../src/transfer.ts";
const reload = (world: World) =>
  decode(JSON.stringify({ world, date: new Date(0).toISOString() })).world;
for (const name of bovids) {
  test(name + "：棲地、補給與教育資料", () => {
    const w = demo(name),
      [doe, buck] = w.animals;
    assert.deepEqual([sex(doe), sex(buck)], ["雌", "雄"]);
    const cash = w.cash;
    assert.ok(
      edit(
        w,
        w.land.findIndex((c) => c.type === "池塘"),
        name,
      ),
    );
    assert.equal(w.cash, cash);
    assert.equal(familySpace(w, doe).demand, pasture[name].area * 3);
    assert.equal(familySpace(w, doe).gap, 0);
    assert.match(care(w, doe).summary, /草食/);
    for (const c of w.land) if (c.type === "食臺") c.stock = 0;
    assert.match(care(w, doe).summary, /已空/);
    assert.equal(
      edit(
        w,
        w.land.findIndex((c) => c.type === "食臺"),
        "補料",
      ),
      "",
    );
    assert.ok(w.cash < cash && care(w, doe).stock > 0);
    assert.ok(
      plate(name).source.includes(catalog[name].latin.replace(" ", "_")),
    );
    assert.ok(Math.abs(deerSize(name) * 2.4 - catalog[name].length) < 1e-6);
  });
  test(name + "：求偶、妊娠跨存檔、親子與營收", () => {
    let w = demo(name);
    assert.equal(begin(w, 1, 2), "");
    assert.ok(cancel(w, 1));
    assert.equal(begin(w, 2, 1), "");
    for (let i = 0; i < 3600 && !w.animals[0].brood?.laid; i++) tick(w);
    const dam = w.animals[0];
    assert.ok(dam.brood?.laid);
    assert.equal(cancel(w, 1), false);
    const laid = dam.brood.laid;
    w = reload(w);
    for (let i = 0; i < 1800 && !w.animals[2]; i++) tick(w);
    assert.equal(w.animals.length, 3);
    assert.ok(w.time >= laid + incubation[name] * 10);
    const baby = w.animals[2];
    assert.equal(baby.parents?.dam, 1);
    assert.equal(baby.parents?.sire, 2);
    assert.equal(growth(baby, w.time).stage, "幼年");
    assert.ok(pigmentLabel(w, baby));
    assert.deepEqual(reload(w), w);
    assert.ok(w.animals.every((a) => a.health === 100));
    assert.ok(w.sales && w.views && w.keeper);
    assert.equal(w.cash, 6000 + w.tickets + w.sales - w.spent);
    for (let i = 0; i < pasture[name].minutes * 600; i++) tick(w);
    assert.equal(growth(baby, w.time).stage, "成年");
    assert.equal(baby.health, 100);
    assert.deepEqual(reload(w), w);
  });
  test(name + "：從空地完成救援、檢疫，可放歸或在合適棲地安置", () => {
    let w = fresh();
    assert.ok(!extinct(name));
    assert.match(plate(name).era, /現代/);
    assert.equal(establish(w), "");
    assert.equal(nextTask(w, name), "救援");
    for (let i = 0; i < 14 && nextTask(w, name); i++) {
      const t = nextTask(w, name)!;
      if (!w.institute!.materials) assert.equal(supplies(w), "");
      assert.equal(commission(w, name, t), "");
      for (let k = 0; k < projects[t].ticks; k++) tick(w);
      w = reload(w);
    }
    assert.equal(w.institute!.current?.phase, "可安置");
    assert.equal(reserve(reload(w), "放歸"), "");
    const before = structuredClone(w);
    assert.ok(receive(w, 5 + N * 6));
    assert.deepEqual(w, before);
    for (let x = 3; x <= 11; x++)
      for (let y = 4; y <= 10; y++) {
        const edge = x === 3 || x === 11 || y === 4 || y === 10;
        const tool = edge
          ? x === 4 && y === 4
            ? "工作門"
            : "圍欄"
          : y === 5 && x === 5
            ? "食臺"
            : y === 8 && x >= 6 && x <= 9
              ? "池塘"
              : undefined;
        if (!tool) continue;
        assert.equal(edit(w, x + N * y, tool), "");
      }
    const p = 6 + N * 6;
    assert.equal(receive(w, p), "");
    assert.equal(w.animals.length, 1);
    assert.equal(w.animals[0].species, name);
    assert.ok(receive(w, p + 1));
    assert.deepEqual(reload(w), w);
  });
}

import { readFileSync } from "node:fs";
import { NullEngine, Scene, LoadAssetContainerAsync } from "@babylonjs/core";
import "@babylonjs/loaders/glTF/index.js";
import { proportions } from "../src/growth.ts";
test("九份實際 GLB 的幼羚逐步長角，成年雌雄均有永久角，重新採樣不累積", async () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  try {
    for (const name of bovids)
      for (const lod of ["", "-mid", "-far"]) {
        const key = catalog[name].asset + lod;
        const asset = await LoadAssetContainerAsync(
          new Uint8Array(readFileSync("public/" + key + ".glb")),
          scene,
          { pluginExtension: ".glb" },
        );
        const inst = asset.instantiateModelsToScene();
        const rig = inst.skeletons[0];
        // Inspect the rigid horn vertices in bind space, before animation.
        // The three profiles must keep their sweep, height and helical spread at every LOD.
        const mesh = asset.meshes.find((m) => m.skeleton)!;
        const position = mesh.getVerticesData("position")!;
        const joints = mesh.getVerticesData("matricesIndices")!;
        for (const side of ["l", "r"]) {
          const bone = mesh
            .skeleton!.bones.find((b) => b.name === "horn_" + side)!
            .getIndex();
          let minX = Infinity,
            maxX = -Infinity,
            top = 0,
            span = 0;
          for (let i = 0; i < position.length / 3; i++) {
            if (joints[i * 4] !== bone) continue;
            minX = Math.min(minX, position[i * 3]);
            maxX = Math.max(maxX, position[i * 3]);
            top = Math.max(top, position[i * 3 + 1]);
            span = Math.max(span, Math.abs(position[i * 3 + 2]));
          }
          assert.equal(top > 2.58, name === "南非劍羚", key);
          assert.equal(maxX - minX > 0.84, name === "彎角劍羚", key);
          assert.equal(span > 0.23, name === "旋角羚", key);
        }
        const fit = proportions(rig, name);
        const group = inst.animationGroups[0];
        group.start(true, 1, group.from, group.to).pause();
        for (const [young, male, expected, phase] of [
          [0, true, 1, 0],
          [0, false, 0.92, 0],
          [1, true, 0.001],
          [0.25, true, 0.7275],
          [0, true, 1],
          [0, false, 0.92],
          [0, true, 1],
        ] as const) {
          group.goToFrame(group.from + 0.14 * (group.to - group.from));
          fit(young, 0, male, phase);
          for (const side of ["l", "r"]) {
            const node = rig.bones
              .find((b) => b.name === "horn_" + side)!
              .getTransformNode()!;
            assert.ok(
              node.scaling
                .asArray()
                .every((v) => Math.abs(v - expected) < 1e-5),
              key,
            );
          }
        }
        inst.dispose();
        asset.dispose();
      }
  } finally {
    scene.dispose();
    engine.dispose();
  }
});
