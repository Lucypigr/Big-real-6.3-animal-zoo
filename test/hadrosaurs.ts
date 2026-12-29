import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, edit, tick, fresh, N, type World } from "../src/world.ts";
import { hadrosaurs, sedge } from "../src/hadrosaurs.ts";
import { begin, cancel, incubation } from "../src/family.ts";
import { growth } from "../src/growth.ts";
import { care } from "../src/care.ts";
import { decode } from "../src/archive.ts";
import { plate } from "../src/fieldGuide.ts";
import { shares, setMixing } from "../src/mixing.ts";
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
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
for (const name of hadrosaurs) {
  test(name + "：水岸、植物食臺、共棲與領域限制", () => {
    const w = demo(name);
    const a = w.animals[0];
    const cash = w.cash;
    const pond = w.land.findIndex((c) => c.type === "池塘");
    assert.ok(edit(w, pond, name));
    assert.equal(w.cash, cash);
    assert.ok(!shares(w, name, "普氏野馬"));
    assert.equal(setMixing(w, "草食共棲"), "");
    assert.ok(shares(w, name, "普氏野馬"));
    assert.ok(!shares(w, name, "異齒龍"));
    assert.match(care(w, a).summary, /草食/);
    for (let n = 0; n < 500 && a.action !== "進食"; n++) tick(w);
    assert.equal(a.action, "進食");
    assert.ok(a.journal?.some((e) => e.kind === "飲水"));
    const saved = reload(w);
    for (let n = 0; n < 80; n++) {
      tick(w);
      tick(saved);
    }
    assert.deepEqual(w, saved);
    assert.equal(a.health, 100);
  });

  test(name + "：配對可取消，孵化重載和幼體自主攝食成長", () => {
    let w = demo(name);
    assert.equal(begin(w, 1, 2), "");
    assert.ok(cancel(w, 1));
    assert.equal(begin(w, 2, 1), "");
    for (let i = 0; i < 2000 && !w.animals[0].brood?.laid; i++) tick(w);
    assert.ok(w.animals[0].brood?.laid);
    w = reload(w);
    for (let i = 0; i < incubation[name] * 10; i++) tick(w);
    const child = w.animals[2];
    assert.equal(child.parents?.dam, 1);
    assert.equal(child.parents?.sire, 2);
    assert.equal(growth(child, w.time).stage, "幼年");
    let meals = 0,
      drinks = 0;
    for (let i = 0; i < sedge[name].nursery.minutes * 600; i++) {
      tick(w);
      const e = child.journal?.at(-1);
      if (e?.at === w.time) {
        if (e.kind === "飲水") drinks++;
        if (e.kind === "進食") meals++;
      }
    }
    assert.ok(meals > 1 && drinks > 1);
    assert.equal(child.health, 100);
    assert.equal(growth(child, w.time).stage, "成年");
    assert.ok(w.views && w.sales && w.keeper);
    assert.deepEqual(reload(w), w);
  });

  test(name + "：從空地完成發掘、考證、復育、檢疫與安置，禁止放歸", () => {
    let w = fresh();
    assert.ok(extinct(name));
    assert.match(plate(name).era, /推測重建/);
    assert.equal(establish(w), "");
    assert.equal(nextTask(w, name), "發掘");
    for (let i = 0; i < 14 && nextTask(w, name); i++) {
      const t = nextTask(w, name)!;
      if (!w.institute!.materials) assert.equal(supplies(w), "");
      assert.equal(commission(w, name, t), "");
      for (let k = 0; k < projects[t].ticks; k++) tick(w);
      w = reload(w);
    }
    assert.equal(w.institute!.current?.phase, "可安置");
    assert.ok(reserve(w, "放歸"));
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
import {
  NullEngine,
  Scene,
  Mesh,
  LoadAssetContainerAsync,
} from "@babylonjs/core";
import "@babylonjs/loaders/glTF/index.js";
import { development } from "../src/allometry.ts";
import { proportions } from "../src/growth.ts";
import { hadrosaurModels } from "../src/hadrosaurs.ts";
test("九份 GLB 保留不同冠形與喙寬，幼體頭冠和腰身長成後還原", async () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  try {
    for (const name of hadrosaurs) {
      const { asset, length } = hadrosaurModels[name];
      for (const lod of ["", "-mid", "-far"]) {
        const key = asset + lod;
        const model = await LoadAssetContainerAsync(
          new Uint8Array(readFileSync("public/" + key + ".glb")),
          scene,
          { pluginExtension: ".glb" },
        );
        const mesh = model.meshes.find((m) => m.skeleton) as Mesh;
        const rig = mesh.skeleton!;
        const head = rig.bones.find((b) => b.name === "head")!.getIndex();
        const crest = rig.bones.find((b) => b.name === "crest")!;
        const position = mesh.getVerticesData("position")!,
          index = mesh.getVerticesData("matricesIndices")!;
        let back = 1,
          top = 0,
          bill = 0;
        for (let i = 0; i < position.length / 3; i++) {
          const x = position[3 * i] / length;
          // Measure the upper keratin margin separately from the flared lower jaw.
          if (x > 0.448 && index[4 * i] === head)
            bill = Math.max(bill, Math.abs(position[3 * i + 2]) / length);
          if (index[4 * i] !== crest.getIndex()) continue;
          back = Math.min(x, back);
          top = Math.max(top, position[3 * i + 1] / length);
        }
        assert.equal(back < 0.29, name === "副櫛龍", key);
        assert.equal(top > 0.302, name === "冠龍", key);
        assert.equal(bill > 0.031, name === "埃德蒙頓龍", key);
        const fit = proportions(rig, name),
          grow = development(mesh, name);
        const node = crest.getTransformNode()!;
        for (const young of [1, 0.5, 0]) {
          fit(young);
          grow(young);
          assert.ok(Math.abs(node.scaling.x - (1 - 0.76 * young)) < 1e-5);
          assert.equal(!!mesh.morphTargetManager, !!young);
        }
        model.dispose();
      }
    }
  } finally {
    scene.dispose();
    engine.dispose();
  }
});

import { billApproach } from "../src/hadrosaurs.ts";
import { pitch } from "../src/terrain.ts";
import { biteStance } from "../src/feeding.ts";
import { traySlot } from "../src/provisions.ts";

test("長喙接近食槽不能倒轉，足部補償後四向均可銜取", () => {
  for (const name of hadrosaurs) {
    const L = hadrosaurModels[name].length;
    for (const size of [1, 0.44]) {
      const reach = billApproach(0.4 * L * size, pitch);
      assert.ok(reach < pitch);
      const tilt =
        Math.asin((0.238 - 0.105 / L) / Math.hypot(0.308, 0.058)) -
        Math.atan2(0.058, 0.308);
      const tip =
        (0.161 + 0.308 * Math.cos(tilt) - 0.058 * Math.sin(tilt)) * size * L;
      for (const yaw of [0, Math.PI, Math.PI * 0.5, -Math.PI * 0.5]) {
        const slot = traySlot(9);
        const meal = biteStance(9, yaw, reach, size, 0, false, 17, false, 0, L);
        const dx = (reach - tip) * Math.cos(yaw) + meal.dx - slot.x;
        const dz = (tip - reach) * Math.sin(yaw) + meal.dz - slot.z;
        assert.ok(Math.hypot(dx, dz) < 0.1);
      }
    }
  }
});
