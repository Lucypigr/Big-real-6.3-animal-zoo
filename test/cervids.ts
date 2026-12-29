import { test } from "node:test";
import assert from "node:assert/strict";
import { cervids, deerSize, pasture } from "../src/equids.ts";
import { catalog, demo, edit, tick, type World } from "../src/world.ts";
import { decode } from "../src/archive.ts";
import { care } from "../src/care.ts";
import { begin, cancel, familySpace, sex, incubation } from "../src/family.ts";
import { growth } from "../src/growth.ts";
import { plate } from "../src/fieldGuide.ts";
import { pigmentLabel } from "../src/pigment.ts";
const reload = (world: World) =>
  decode(JSON.stringify({ world, date: new Date(0).toISOString() })).world;
for (const name of cervids) {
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
  });
}

import { readFileSync } from "node:fs";
import { NullEngine, Scene, LoadAssetContainerAsync } from "@babylonjs/core";
import "@babylonjs/loaders/glTF/index.js";
import { proportions } from "../src/growth.ts";
test("九份實際 GLB 的雌鹿、幼鹿、亞成年與成年雄鹿角長分離，重新採樣不累積", async () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  try {
    for (const name of cervids)
      for (const lod of ["", "-mid", "-far"]) {
        const key = catalog[name].asset + lod;
        const asset = await LoadAssetContainerAsync(
          new Uint8Array(readFileSync("public/" + key + ".glb")),
          scene,
          { pluginExtension: ".glb" },
        );
        const inst = asset.instantiateModelsToScene();
        const rig = inst.skeletons[0];
        const fit = proportions(rig, name);
        const group = inst.animationGroups[0];
        group.start(true, 1, group.from, group.to).pause();
        for (const [young, male, expected] of [
          [1, true, 0.001],
          [0.25, true, 0.4],
          [0, true, 1],
          [0, false, 0.001],
          [0, true, 1],
        ] as const) {
          group.goToFrame(group.from + 0.14 * (group.to - group.from));
          fit(young, 0, male);
          for (const side of ["l", "r"]) {
            const node = rig.bones
              .find((b) => b.name === "antler_" + side)!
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
