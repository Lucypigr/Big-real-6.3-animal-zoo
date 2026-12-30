import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, edit, tick, fresh, N, type World } from "../src/world.ts";
import { ceratopsians, scrub } from "../src/ceratopsians.ts";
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
for (const name of ceratopsians) {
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
    for (let i = 0; i < scrub[name].nursery.minutes * 600; i++) {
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
  LoadAssetContainerAsync,
  type Mesh,
} from "@babylonjs/core";
import "@babylonjs/loaders/glTF/index.js";
import { catalog } from "../src/world.ts";
import { dromaeosaurs } from "../src/dromaeosaurs.ts";
import { coat } from "../src/markings.ts";
import { neutralSample, neutralUV } from "../src/atlas.ts";
test("角龍與馳龍十八個實際 LOD 老年紋理限於頸盾和後頸，不污染五官與同模型個體", async () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  try {
    for (const name of [...ceratopsians, ...dromaeosaurs])
      for (const lod of ["", "-mid", "-far"]) {
        const key = catalog[name].asset + lod;
        const asset = await LoadAssetContainerAsync(
          new Uint8Array(readFileSync("public/" + key + ".glb")),
          scene,
          { pluginExtension: ".glb" },
        );
        const inst = asset.instantiateModelsToScene(),
          mesh = inst.rootNodes[0]
            .getChildMeshes()
            .find((m) => m.skeleton) as Mesh;
        const base = mesh.geometry!,
          old = Array.from(base.getVerticesData("color")!),
          uv = mesh.getVerticesData("uv")!,
          pos = mesh.getVerticesData("position")!;
        const paint = coat(mesh, name, 0);
        paint(0, 0, true);
        const c = mesh.getVerticesData("color")!,
          stride = (3 * old.length) / pos.length;
        let changed = 0;
        for (let i = 0; i < pos.length / 3; i++) {
          const diff = Math.max(
            ...[0, 1, 2].map((j) =>
              Math.abs(c[i * 4 + j] - old[i * stride + j]),
            ),
          );
          if (diff < 0.001) continue;
          assert.ok(
            !neutralSample(neutralUV.plumage, uv[2 * i], uv[2 * i + 1]),
            key,
          );
          if (ceratopsians.some((n) => n === name))
            assert.ok(uv[2 * i] > 0.8, key);
          else
            assert.ok(
              pos[i * 3 + 1] > 0.3 * catalog[name].length &&
                pos[i * 3] > 0.1 * catalog[name].length,
              key,
            );
          changed++;
        }
        assert.ok(changed > 10, key + " " + changed);
        const aged = mesh.geometry!;
        const peer = asset.instantiateModelsToScene();
        const other = peer.rootNodes[0]
          .getChildMeshes()
          .find((m) => m.skeleton) as Mesh;
        assert.ok(other.geometry === base, key);
        const second = coat(other, name, 0);
        second(0, 0, true);
        assert.ok(other.geometry === aged, key);
        paint(0);
        assert.equal(mesh.geometry, base);
        assert.deepEqual(Array.from(base.getVerticesData("color")!), old);
        paint(0, 0, true);
        assert.ok(mesh.geometry === aged, key);
        paint(0);
        second(0);
        assert.ok(aged.isDisposed(), key);
        peer.dispose();
        inst.dispose();
        asset.dispose();
      }
  } finally {
    scene.dispose();
    engine.dispose();
  }
});
