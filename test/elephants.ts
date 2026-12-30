import {bindEars} from "../src/earMotion.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { elephants } from "../src/elephants.ts";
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
for (const name of elephants) {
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
    assert.match(plate(name).source, /elephant|mammoth/);
    assert.ok(w.land.filter((c) => c.type === "觀景臺").length >= 2);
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
  test(name + "：從空地完成救援或復育、檢疫、驗證放歸資格與棲地安置", () => {
    let w = fresh();
    assert.equal(extinct(name), name === "長毛象");
    assert.match(plate(name).era, name === "長毛象" ? /推測重建/ : /現代/);
    assert.equal(establish(w), "");
    assert.equal(nextTask(w, name), name === "長毛象" ? "發掘" : "救援");
    for (let i = 0; i < 14 && nextTask(w, name); i++) {
      const t = nextTask(w, name)!;
      if (!w.institute!.materials) assert.equal(supplies(w), "");
      assert.equal(commission(w, name, t), "");
      for (let k = 0; k < projects[t].ticks; k++) tick(w);
      w = reload(w);
    }
    assert.equal(w.institute!.current?.phase, "可安置");
    if (name === "長毛象") assert.ok(reserve(reload(w), "放歸"));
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
import { elephantModels } from "../src/elephants.ts";
test("九份 GLB 保留鼻節、耳展與獠牙，幼體和母象齒長按年齡及物種調整", async () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  try {
    for (const name of elephants) {
      const { asset } = elephantModels[name];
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

        for (let i = 1; i < 12; i++)
          assert.equal(joint("trunk" + i).getParent()!.name, "trunk" + (i - 1));
        const fan=bindEars(rig,model.animationGroups[0]);
        const earPose=()=>["ear_1_l","ear_1_r","ear_2_l","ear_2_r"].map(n=>joint(n).getTransformNode()!.rotationQuaternion!.clone());
        fan({phase:0,weight:1,relief:0});
        const first=earPose();
        fan({phase:.5,weight:1,relief:0});
        const next=earPose();
        for(let j=0;j<4;j++)assert.ok(first[j].subtract(next[j]).length()>.01,key+" joint "+j);
        fan({phase:1,weight:1,relief:0});
        for(const [j,q] of earPose().entries())assert.ok(first[j].subtract(q).length()<.001,key+" seam "+j);
        const ears = new Set(
          ["ear_2_l", "ear_2_r"].map((n) => joint(n).getIndex()),
        );
        const ivory = new Set(
          ["tusk_l", "tusk_r"].map((n) => joint(n).getIndex()),
        );
        let width = 0,
          length = 0;
        for (let i = 0; i < position.length / 3; i++) {
          const id = index[4 * i];
          if (ears.has(id))
            width = Math.max(width, Math.abs(position[i * 3 + 2]));
          if (ivory.has(id)) length = Math.max(length, position[i * 3]);
        }
        assert.equal(width > 1.126, name === "非洲草原象", key);
        assert.equal(width < 0.868, name === "長毛象", key);
        assert.equal(length < 3.318, name === "亞洲象", key);
        const fit = proportions(rig, name),
          grow = development(mesh, name);
        for (const young of [1, 0.5, 0]) {
          grow(young);
          assert.equal(!!mesh.morphTargetManager, !!young);
          const tusk = joint("tusk_l").getTransformNode()!;
          fit(young, 0, true);
          assert.ok(
            Math.abs(tusk.scaling.x - Math.max(0.005, 1 - 1.14 * young)) < 1e-5,
            key,
          );
          fit(young, 0, false);
          assert.ok(
            Math.abs(
              tusk.scaling.x -
                Math.max(
                  0.005,
                  (1 - 1.14 * young) * (name === "亞洲象" ? 0.06 : 0.78),
                ),
            ) < 1e-5,
            key,
          );
          const head = joint("head").getTransformNode()!,
            nose = joint("nose").getTransformNode()!;
          assert.ok(Math.abs(head.scaling.y * nose.scaling.y - 1) < 1e-5);
        }
        model.dispose();
      }
    }
  } finally {
    scene.dispose();
    engine.dispose();
  }
});

import {coolingText, heatAt, fanRate} from "../src/earCooling.ts";
import {protect,toggleDisasters} from "../src/hazards.ts";

for (const species of elephants) {
  test(species+" 在高溫扇耳，保留基本飲水需求及溫控站效益",()=>{
    const w=demo(species);
    assert.equal(coolingText(w,w.animals[0]),"");
    w.climate={version:1,region:4,seed:4};
    const cool=structuredClone(w);
    cool.climate!.seed=1;
    assert.equal(heatAt(cool),0);
    const a=w.animals[0];
    assert.match(coolingText(w,a),/扇耳/);
    assert.notEqual(fanRate(a,species,1,1).phase,fanRate(w.animals[1],species,1,1).phase);
    tick(w);
    tick(cool);
    assert.equal(a.thirst,0);
    const saved=reload(w);
    for(let t=0;t<29;t++){
      tick(w);tick(cool);tick(saved);
      assert.ok(a.thirst>cool.animals[0].thirst);
      assert.ok(a.thirst<.16*(t+1));
    }
    assert.deepEqual(w,saved);
    w.time=1799;
    toggleDisasters(w);
    tick(w);
    assert.equal(w.hazards?.current?.kind,"熱浪");
    while(w.time<w.hazards!.current!.start)tick(w);
    const control=structuredClone(w);
    assert.match(protect(control),/溫控站/);
    const b=control.animals[0];
    a.thirst=b.thirst=0;
    tick(w);tick(control);
    assert.ok(a.thirst>b.thirst && b.thirst>.12);
    assert.ok(a.thirst<=.3);
  });
}

import { bindTransfer, transferWeight } from "../src/elephantDrink.ts";
import { Vector3 as Vec } from "@babylonjs/core";
test("象鼻汲水前半保持原水位，送水到下唇並回正，九份骨架均不影響象牙和耳朵", async () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  try {
    for (const species of elephants)
      for (const suffix of ["", "-mid", "-far"]) {
        const asset = elephantModels[species].asset + suffix;
        const pack = await LoadAssetContainerAsync(
          new Uint8Array(readFileSync("public/" + asset + ".glb")),
          scene,
          { pluginExtension: ".glb" },
        );
        const model = pack.instantiateModelsToScene(),
          rig = model.skeletons[0],
          clip = model.animationGroups[0];
        clip.start(true).pause();
        const apply = bindTransfer(rig, clip);
        const joint = (name: string) => rig.bones.find((b) => b.name === name)!;
        const matrix = (name: string) =>
          joint(name).getTransformNode()!.computeWorldMatrix(true);
        const local = Vec.TransformCoordinates(
          new Vec(2.891, 0.089, 0),
          joint("trunk11").getAbsoluteInverseBindMatrix(),
        );
        const tip = () => Vec.TransformCoordinates(local, matrix("trunk11"));
        function sample(t: number) {
          clip.goToFrame((clip.to * (201 + (48 * t) / 30)) / 249);
          const old = tip();
          const fixed = ["ear_1_l", "ear_2_r", "tusk_l", "tusk_r", "head"].map(
            (n) => [n, matrix(n).clone()] as const,
          );
          apply(t / 30);
          for (const [n, m] of fixed)
            assert.ok(matrix(n).equalsWithEpsilon(m, 0.00001));
          if (!transferWeight(t / 30))
            assert.ok(Vec.Distance(tip(), old) < 0.00001);
          return Vec.Distance(tip(), matrix("mouth").getTranslation());
        }
        const gaps = Array.from({ length: 31 }, (_, t) => sample(t));
        console.log(
          asset,
          gaps
            .slice(15)
            .map((v) => v.toFixed(2))
            .join(" "),
        );
        assert.ok(gaps[22] < gaps[15] * 0.26);
        assert.ok(gaps[30] > gaps[22] * 3);
        for (let t = 15; t < 22; t++)
          assert.ok(gaps[t + 1] < gaps[t], asset + " lift " + t);
        for (let t = 24; t < 30; t++)
          assert.ok(gaps[t + 1] > gaps[t], asset + " release " + t);
        assert.ok(Math.abs(sample(22) - gaps[22]) < 1e-5);
        model.dispose();
        pack.dispose();
      }
  } finally {
    scene.dispose();
    engine.dispose();
  }
});
