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
        for (const [young, male, expected, phase] of [
          [0, true, 0.001, 0],
          [0, true, 0.5, 0.5],
          [0, true, 0.5, 0.5],
          [0, false, 0.001, 0.5],
          [0.25, true, 0.2, 0.5],
          [1, true, 0.001],
          [0.25, true, 0.4],
          [0, true, 1],
          [0, false, 0.001],
          [0, true, 1],
        ] as const) {
          group.goToFrame(group.from + 0.14 * (group.to - group.from));
          fit(young, 0, male, phase);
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

import { enableClimate } from "../src/climate.ts";
import { moult, moultText } from "../src/moult.ts";

test("三種鹿每年落角一次，護照、讀檔、季節開關與性別保持一致", () => {
  for (const species of cervids) {
    const w = demo(species);
    const [doe, buck] = w.animals;
    assert.equal(moultText(w, buck), "");
    enableClimate(w);
    assert.doesNotMatch(moultText(w, doe), /角/);
    const original = structuredClone(w);
    let prev = moult(buck, 7199)!.antler,
      cast = 0;
    const moved = {
      ...buck,
      id: 50,
      passport: { park: 0, number: buck.id, hop: 1 },
    };
    for (let i = 0; i < 7200; i++) {
      const m = moult(buck, i)!;
      assert.ok(m.antler >= 0 && m.antler <= 1);
      if (m.antler < prev) {
        cast++;
        assert.equal(m.antler, 0);
        assert.equal(prev, 1);
      } else assert.ok(m.antler - prev < 0.001);
      prev = m.antler;
      assert.deepEqual(m, moult(moved, i + 7200));
    }
    assert.equal(cast, 1);
    assert.deepEqual(w, original);
    const restored = reload(w);
    assert.equal(moultText(restored, restored.animals[1]), moultText(w, buck));
    enableClimate(restored);
    assert.equal(moultText(restored, restored.animals[1]), "");
    const fawn = demo(species, true);
    fawn.animals[0].sex = "雄";
    enableClimate(fawn);
    assert.match(moultText(fawn, fawn.animals[0]), /幼鹿未長角/);
  }
});

test("北極狐夏毛與鹿冬毛錯季，印度花鹿保留斑列，赤狐不套用", () => {
  const [fox, sika, chital, red] = (
    ["北極狐", "梅花鹿", "印度花鹿", "赤狐"] as const
  ).map((s) => demo(s).animals[1]);
  for (const t of [0, 900, 1800, 3300, 4700, 6300]) {
    assert.equal(moult(fox, t)!.band + moult(sika, t)!.band, 8);
    assert.equal(moult(chital, t)!.band, 0);
    assert.equal(moult(red, t), undefined);
  }
  assert.equal(moult(fox, 3300)!.band, 8);
  assert.equal(moult(fox, 6300)!.band, 0);
  assert.notEqual(
    moult(chital, 1800)!.antler,
    moult({ ...chital, id: 4 }, 1800)!.antler,
  );
});

import { coat } from "../src/markings.ts";
import type { Mesh } from "@babylonjs/core";
test("三階四物種換毛可還原，毛色不污染同模型個體，換季不累積表面", async () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  try {
    for (const name of [...cervids, "北極狐"] as const)
      for (const lod of ["", "-mid", "-far"]) {
        const key = catalog[name].asset + lod;
        const asset = await LoadAssetContainerAsync(
          new Uint8Array(readFileSync("public/" + key + ".glb")),
          scene,
          { pluginExtension: ".glb" },
        );
        const inst = asset.instantiateModelsToScene();
        const mesh = inst.rootNodes[0]
          .getChildMeshes()
          .find((m) => m.skeleton) as Mesh;
        const base = mesh.geometry!;
        const n = scene.geometries.length;
        const original = Array.from(base.getVerticesData("color")!);
        const paint = coat(mesh, name, 0);
        const a = demo(name).animals[1];
        for (const t of [300, 900, 1500, 2100, 4800, 5700, 6900, 1500]) {
          const band = moult(a, t)!.band;
          paint(0, 0, false, band);
          assert.equal(mesh.geometry === base, !band, key);
          assert.ok(scene.geometries.length <= n + 1, key);
        }
        paint(0);
        assert.equal(mesh.geometry, base);
        assert.deepEqual(Array.from(base.getVerticesData("color")!), original);
        inst.dispose();
        asset.dispose();
      }
  } finally {
    scene.dispose();
    engine.dispose();
  }
});

test("再生末期不提前顯示百分之百，落角季幼鹿不誤報落角", () => {
  const w = demo("白尾鹿", true);
  enableClimate(w);
  w.time = 1500;
  assert.match(moultText(w, w.animals[1]), /長角 99%/);
  const f = demo("梅花鹿", true);
  enableClimate(f);
  f.animals[0].sex = "雄";
  f.time = 420;
  assert.match(moultText(f, f.animals[0]), /幼鹿未長角/);
});
