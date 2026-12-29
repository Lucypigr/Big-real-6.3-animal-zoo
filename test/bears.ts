import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, edit, tick, fresh, N, type World } from "../src/world.ts";
import { bears, ursids } from "../src/bears.ts";
import { begin, cancel, incubation } from "../src/family.ts";
import { growth } from "../src/growth.ts";
import { care } from "../src/care.ts";
import { decode } from "../src/archive.ts";
import { plate } from "../src/fieldGuide.ts";
import { shares, setMixing, divert } from "../src/mixing.ts";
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
for (const name of bears) {
  test(name + "：水岸、食臺、共棲與領域限制", () => {
    const w = demo(name);
    const a = w.animals[0];
    const cash = w.cash;
    const pond = w.land.findIndex((c) => c.type === "池塘");
    assert.ok(edit(w, pond, name));
    assert.equal(w.cash, cash);
    assert.ok(!shares(w, name, "普氏野馬"));
    assert.equal(setMixing(w, "草食共棲"), "");
    assert.ok(!shares(w, name, "普氏野馬"));
    assert.ok(!shares(w, name, "異齒龍"));
    assert.match(care(w, a).summary, /食/);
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

  if (name === "棕熊")
    test(name + "：飢餓觸發實際追逐，可分流且存讀不重複傷害", () => {
      const w = fresh();
      assert.equal(setMixing(w, "風險管理"), "");
      assert.equal(edit(w, 82, name), "");
      assert.equal(edit(w, 84, "梅花鹿"), "");
      // The brown bear must close the gap before intervention.
      for (let i = 0; i < 80; i++) tick(w);
      const [hunter, prey] = w.animals;
      assert.equal(hunter.action, "追逐");
      assert.equal(prey.action, "逃避");
      assert.notEqual(hunter.p, 82);
      assert.equal(divert(w), "");
      const safe = reload(w);
      for (let i = 0; i < 90; i++) tick(safe);
      assert.equal(safe.mixing?.injuries, 0);
      assert.equal(safe.mixing?.alerts.length, 0);
    });
  test(name + "：配對可取消，妊娠重載和幼體自主攝食成長", () => {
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
    for (let i = 0; i < ursids[name].minutes * 600; i++) {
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

  test(name + "：從空地完成救援或復育、檢疫、驗證放歸資格與棲地安置", () => {
    let w = fresh();
    assert.equal(extinct(name), name === "洞熊");
    assert.match(plate(name).era, name === "洞熊" ? /推測重建/ : /現代/);
    assert.equal(establish(w), "");
    assert.equal(nextTask(w, name), name === "洞熊" ? "發掘" : "救援");
    for (let i = 0; i < 14 && nextTask(w, name); i++) {
      const t = nextTask(w, name)!;
      if (!w.institute!.materials) assert.equal(supplies(w), "");
      assert.equal(commission(w, name, t), "");
      for (let k = 0; k < projects[t].ticks; k++) tick(w);
      w = reload(w);
    }
    assert.equal(w.institute!.current?.phase, "可安置");
    if (name === "洞熊") assert.ok(reserve(reload(w), "放歸"));
    else assert.equal(reserve(reload(w), "放歸"), "");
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
import { bearModels } from "../src/bears.ts";
test("九份 GLB 保留蹠行厚掌、耳廓和短尾，幼體頭部和腰身長成後還原", async () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  try {
    for (const name of bears) {
      const { asset } = bearModels[name];
      for (const lod of ["", "-mid", "-far"]) {
        const key = asset + lod;
        const model = await LoadAssetContainerAsync(
          new Uint8Array(readFileSync("public/" + key + ".glb")),
          scene,
          { pluginExtension: ".glb" },
        );
        const mesh = model.meshes.find((m) => m.skeleton) as Mesh;
        const rig = mesh.skeleton!;

        const position = mesh.getVerticesData("position")!,
          index = mesh.getVerticesData("matricesIndices")!;
        const joint = (n: string) => rig.bones.find((b) => b.name === n)!;
        const nose = joint("nose").getIndex();
        const ears = new Set(
          ["ear_1_l", "ear_1_r"].map((n) => joint(n).getIndex()),
        );
        const toes = new Set(
          Array.from({ length: 5 }, (_, i) =>
            joint("fore1Digit" + i).getIndex(),
          ),
        );
        const sole = new Set<number>();
        const colors = mesh.getVerticesData("color")!;
        let forehead = 0, bib = 0;
        let top = 0,
          muzzle = 0;
        for (let i = 0; i < position.length / 3; i++) {
          const id = index[4 * i];
          const x = position[i * 3], y = position[i * 3 + 1], z = position[i * 3 + 2];
          if (x > 1.177 && x < 1.27 && Math.abs(z) < 0.09) forehead = Math.max(forehead, y);
          if (x > 0.7 && x < 1.2 && y > 0.69 && y < 1.3 && colors[4 * i + 2] > 0.21) bib++;
          if (ears.has(id)) top = Math.max(top, position[i * 3 + 1]);
          if (id === nose) muzzle = Math.max(muzzle, position[i * 3]);
          if (toes.has(id) && position[i * 3 + 1] < 0.022) sole.add(id);
        }
        assert.equal(sole.size, 5, key);
        assert.equal(forehead > 1.575, name === "洞熊", key);
        assert.equal(bib > 10, name === "亞洲黑熊", key);
        assert.equal(top > 1.727, name === "亞洲黑熊", key);
        assert.ok(Math.abs(muzzle - ursids[name].lip - 0.085) < 0.01, key);

        const fit = proportions(rig, name),
          grow = development(mesh, name);
        for (const young of [1, 0.5, 0]) {
          fit(young);
          grow(young);
          const scale = (n: string) => joint(n).getTransformNode()!.scaling.x;
          assert.ok(
            Math.abs(scale("head") - 1 - ursids[name].head * young) < 1e-5,
          );
          assert.ok(
            Math.abs(scale("tail_1") - 1 - ursids[name].tail * young) < 1e-5,
          );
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
