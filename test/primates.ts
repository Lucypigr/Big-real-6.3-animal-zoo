import {buildCanopy} from "../src/canopy.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { primates } from "../src/primates.ts";
import { pasture } from "../src/equids.ts";
import { demo, edit, tick, fresh, N, type World } from "../src/world.ts";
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
for (const name of primates) {
  test(name + "：棲地、補給與教育資料", () => {
    const w = demo(name),
      [doe, buck] = w.animals;
    assert.deepEqual([sex(doe), sex(buck)], ["雌", "雄"]);
    assert.equal(w.canopy?.sites[6 + 9 * N]?.open, true);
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
    assert.match(care(w, doe).summary, /雜食/);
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
    assert.match(plate(name).source, /macaque/);
    assert.ok(w.land.filter((c) => c.type === "觀景臺").length >= 2);
  });
  test(name + "：求偶、妊娠跨存檔、親子與營收", () => {
    let w = demo(name);
    assert.equal(begin(w, 1, 2), "");
    assert.ok(cancel(w, 1));
    assert.equal(begin(w, 2, 1), "");
    for (let i = 0; i < 2000 && !w.animals[0].brood?.laid; i++) tick(w);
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
  test(name + "：從空地完成救援、檢疫、驗證放歸資格與棲地安置", () => {
    let w = fresh();
    assert.equal(extinct(name), false);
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
    assert.match(receive(w,p), /攀爬空間/);
    assert.equal(buildCanopy(w, 5 + N * 8),"");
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
import { primateModels } from "../src/primates.ts";
test("九份 GLB 保留完整手足指、攀爬循環和尾椎，幼體的頭顱比例和尾長隨成長改變", async () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  try {
    for (const name of primates) {
      const { asset } = primateModels[name];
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

        for (const limb of ["fore1", "fore-1", "hind1", "hind-1"]) {
          for (let i = 0; i < 5; i++)
            assert.equal(
              joint(limb + "Digit" + i).getParent()!.name,
              limb + "Foot",
            );
        }
        for (let i = 2; i <= 8; i++)
          assert.equal(joint("tail_" + i).getParent()!.name, "tail_" + (i - 1));
        let tail = 0;
        for (let i = 0; i < position.length / 3; i++)
          if (index[4 * i] === joint("tail_8").getIndex())
            tail = Math.max(tail, -position[i * 3]);
        assert.equal(tail < 0.392, name === "日本獼猴", key);
        assert.equal(tail > 0.665, name === "獅尾獼猴", key);
        const clip = model.animationGroups[0];
        clip.start(false).pause();
        const grip = () => {
          const n = joint("fore1Foot").getTransformNode()!;
          n.computeWorldMatrix(true);
          return n.getAbsolutePosition().clone();
        };
        // Babylon includes the empty frame zero before the first authored sample.
        const hands = [250, 274, 298].map((k) => {
          clip.goToFrame((clip.to * (k + 1)) / 299);
          return grip();
        });
        assert.ok(hands[0].subtract(hands[2]).length() < 0.003, key);
        assert.ok(hands[0].subtract(hands[1]).length() > 0.134, key);
        const fit = proportions(rig, name),
          grow = development(mesh, name);
        for (const young of [1, 0.5, 0]) {
          grow(young);
          assert.equal(!!mesh.morphTargetManager, !!young);
          fit(young);
          const head = joint("head").getTransformNode()!,
            t = joint("tail_1").getTransformNode()!;
          assert.ok(
            Math.abs(head.scaling.x - 1 - young * pasture[name].head) < 1e-5,
            key,
          );
          assert.ok(
            Math.abs(t.scaling.x - 1 - young * pasture[name].tail) < 1e-5,
            key,
          );
        }
        model.dispose();
      }
    }
  } finally {
    scene.dispose();
    engine.dispose();
  }
});
