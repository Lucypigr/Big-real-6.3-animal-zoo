import cyprinids from "../src/cyprinids.json" with {type:"json"};
import { createHash } from "node:crypto";
import { checkSkin } from "../tools/skin-check.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const file = "public/koi-far.glb",
  raw = fs.readFileSync(file);
const start = 28 + raw.readUInt32LE(12),
  g = JSON.parse(raw.subarray(20, start - 8));
for (const [field, value] of [
  ["NORMAL", 0],
  ["JOINTS_0", 255],
  ["WEIGHTS_0", 0.125],
  ["POSITION", NaN],
]) {
  test("拒絕受損 GLB " + field, () => {
    const buf = Buffer.from(raw),
      a = g.accessors[g.meshes[0].primitives[0].attributes[field]];
    const base =
      start +
      (g.bufferViews[a.bufferView].byteOffset ?? 0) +
      (a.byteOffset ?? 0);
    if (field === "JOINTS_0") buf.writeUInt8(value, base);
    else
      for (let i = 0; i < (field === "WEIGHTS_0" ? 4 : 3); i++)
        buf.writeFloatLE(value, base + i * 4);
    assert.throws(
      () => checkSkin(buf, g, file),
      new RegExp(field + " .*vertex 0"),
    );
  });
}

import os from "node:os";
import path from "node:path";
import { inspectBatch } from "../tools/lint.mjs";
test("量產一次列出跨骨架及同種不同 LOD 的錯誤，不輸出殘缺清單", () => {
  const stage = fs.mkdtempSync(path.join(os.tmpdir(), "era-check-"));
  try {
    const bad = ["river.glb", "river-mid.glb", "koi-far.glb", "kite-mid.glb"];
    for (const file of fs
      .readdirSync("public")
      .filter((f) => f.endsWith(".glb"))) {
      const to = path.join(stage, file);
      if (bad.includes(file)) fs.writeFileSync(to, "invalid");
      else fs.copyFileSync(path.join("public", file), to);
    }
    // A valid tree with the same names, order, weights and clip list,
    // but an incorrectly attached dorsal fin in exactly one LOD.
    const mid = path.join(stage, "grayling-mid.glb");
    const bytes = fs.readFileSync(mid);
    const size = bytes.readUInt32LE(12);
    const g = JSON.parse(bytes.subarray(20, 20 + size));
    const fin = g.nodes.findIndex(n => n.name === "dorsal_6");
    const tail = g.nodes.find(n => n.name === "peduncle");
    const waist = g.nodes.find(n => n.name === "waist");
    assert.ok(tail.children.includes(fin));
    tail.children.splice(tail.children.indexOf(fin), 1);
    waist.children.push(fin);
    const json = Buffer.from(JSON.stringify(g));
    assert.ok(json.length <= size);
    bytes.fill(32, 20, 20 + size);
    json.copy(bytes, 20);
    fs.writeFileSync(mid, bytes);
    bad.push("grayling-mid.glb joint parents");
    const { failures, models } = inspectBatch(stage);
    assert.equal(models, null);
    const lines = failures.map((line) => line.split(" — ")[0]);
    assert.deepEqual(lines.sort(), bad.sort());
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
  }
});

test("馬科腹部誤綁腿骨，即使權重總和正常也要攔截", () => {
  for (const lod of ["", "-mid", "-far"]) {
    const file = "public/takhi" + lod + ".glb";
    const raw = fs.readFileSync(file);
    const g = JSON.parse(raw.subarray(20, 20 + raw.readUInt32LE(12)));
    checkSkin(raw, g, file);
    // Simulate assigning the barrel to a limb without changing the weight buffer.
    g.nodes.find((n) => n.name === "spine_2").name = "front_leg_upper_l";
    assert.throws(() => checkSkin(raw, g, file), /Equid barrel/);
  }
});

import carpShapes from "../tools/cyprinids.json" with { type: "json" };
const carpProfiles = Object.values(cyprinids).map(p => ({ ...p, ...carpShapes[p.asset] }));
test("鮭科、歐鯽與草魚三段模型的眼位和口裂必須符合該物種設定", () => {
  const profiles = JSON.parse(fs.readFileSync("src/salmonids.json", "utf8"));
  for (const p of [...Object.values(profiles), ...carpProfiles])
    for (const level of ["", "-mid", "-far"]) {
      const file = "public/" + p.asset + level + ".glb";
      const raw = fs.readFileSync(file);
      const g = JSON.parse(raw.subarray(20, 20 + raw.readUInt32LE(12)));
      checkSkin(raw, g, file, p);
      const wrong = structuredClone(p);
      wrong.cranium.eye += 0.007;
      assert.throws(() => checkSkin(raw, g, file, wrong), /pupil/);
      wrong.cranium.eye = p.cranium.eye;
      wrong.cranium.gape += 0.009;
      assert.throws(() => checkSkin(raw, g, file, wrong), /jaw pivot/);
    }
});

test("Leafy Grass 地表基色及 OpenGL 法線符合來源檔案", () => {
  for (const [file, hash] of [
    [
      "grass_leaf.jpg",
      "cfa40bc9d9417d1852db8753a8d5917f110c40101179f63543c382e39bc05e4a",
    ],
    [
      "grass_leaf-n.jpg",
      "832328216adc0a7e1f70a31d5ee48c9ab7f2152d83816122736cf42ac4b2ebd6",
    ],
  ]) {
    assert.equal(
      createHash("sha256")
        .update(fs.readFileSync("public/" + file))
        .digest("hex"),
      hash,
      file,
    );
  }
});

import { NullEngine, Scene, LoadAssetContainerAsync } from "@babylonjs/core";
import "@babylonjs/loaders/glTF/index.js";
import { development } from "../src/allometry.ts";
import { coat, mark } from "../src/markings.ts";

test("二十一個陸生與半水棲模型共用幼體形狀，姿態權重獨立，換毛不漂移，成年及離場釋放形變", async () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  try {
    for (const [file, species] of [
      ["takhi", "普氏野馬"],
      ["river", "灣鱷"],
      ["alligator", "密西西比短吻鱷"],
      ["cuban","古巴鱷"],
      ["tomistoma","馬來長吻鱷"],
      ["freshie", "澳洲淡水鱷"],
      ["sail", "異齒龍"],
    ]) {
      for (const suffix of ["", "-mid", "-far"]) {
        const key = file + suffix;
        const rig = await LoadAssetContainerAsync(
          new Uint8Array(fs.readFileSync("public/" + key + ".glb")),
          scene,
          { pluginExtension: ".glb" },
        );
        const base = rig.meshes.find((m) => m.skeleton),
          p = base.getVerticesData("position").slice();
        const n = scene.morphTargetManagers.length;
        const make = () => {
          const instance = rig.instantiateModelsToScene();
          const mesh = instance.rootNodes[0]
            .getChildMeshes()
            .find((m) => m.skeleton);
          const fit = development(mesh, species),
            paint = coat(mesh, species, 0);
          return {
            instance,
            mesh,
            age: (t) => {
              paint(t);
              fit(t);
            },
          };
        };
        const a = make(),
          b = make();
        a.age(1);
        b.age(0.7);
        const target = a.mesh.morphTargetManager.getTarget(0),
          other = b.mesh.morphTargetManager.getTarget(0);
        const q = target.getPositions(),
          normals = target.getNormals();
        assert.equal(scene.morphTargetManagers.length, n + 2);
        assert.equal(q, other.getPositions());
        assert.notEqual(target, other);
        assert.equal(target.influence, 1);
        assert.equal(other.influence, 0.7);
        let lift = 0,
          drop = 0,
          narrow = 0;
        for (let i = 0; i < p.length; i += 3) {
          assert.equal(q[i], p[i]);
          if (p[i + 1] < 0.08 || p[i] > (file === "takhi" ? 0.94 : 1.1))
            assert.equal(q[i + 1], p[i + 1], key);
          assert.ok(
            Math.abs(
              Math.hypot(normals[i], normals[i + 1], normals[i + 2]) - 1,
            ) < 1e-5,
            key,
          );
          lift = Math.max(lift, q[i + 1] - p[i + 1]);
          drop = Math.max(drop, p[i + 1] - q[i + 1]);
          narrow = Math.max(narrow, Math.abs(p[i + 2]) - Math.abs(q[i + 2]));
        }
        assert.ok(
          lift > (file === "takhi" ? 0.1 : 0.02) && narrow > 0.03,
          key + " " + [lift, narrow],
        );
        if (file === "sail") assert.ok(drop > 0.37);
        if (file === "takhi")
          assert.ok(drop > 0.026 && drop < 0.095, key + " mane " + drop);
        a.age(0.3);
        assert.equal(target.influence, 0.3);
        a.age(0);
        assert.equal(a.mesh.morphTargetManager, null);
        assert.equal(scene.morphTargetManagers.length, n + 1);
        assert.equal(other.influence, 0.7);
        assert.deepEqual(base.getVerticesData("position"), p);
        a.instance.dispose();
        b.instance.dispose();
        assert.equal(scene.morphTargetManagers.length, n);
        rig.dispose();
      }
    }
  } finally {
    scene.dispose();
    engine.dispose();
  }
});

import salmonids from "../src/salmonids.json" with { type: "json" };
test("六種幼魚三階模型收腹縮腰且保留口部、背鰭高度及尾扇", async () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  try {
    for (const [species, { asset, length }] of Object.entries({
      錦鯉: { asset: "koi", length: 0.789 },
      ...salmonids,
      ...cyprinids,
    })) {
      const scale = length / 0.789;
      for (const suffix of ["", "-mid", "-far"]) {
        const key = asset + suffix;
        const rig = await LoadAssetContainerAsync(
          new Uint8Array(fs.readFileSync("public/" + key + ".glb")),
          scene,
          { pluginExtension: ".glb" },
        );
        const a = rig.instantiateModelsToScene(),
          mesh = a.rootNodes[0].getChildMeshes().find((m) => m.skeleton);
        const fit = development(mesh, species),
          p = mesh.getVerticesData("position").slice();
        fit(1);
        const target = mesh.morphTargetManager.getTarget(0),
          q = target.getPositions(),
          n = target.getNormals();
        let lift = 0,
          narrow = 0;
        for (let i = 0; i < p.length; i += 3) {
          const x = p[i] / scale,
            y = p[i + 1] / scale;
          assert.equal(q[i], p[i]);
          if (x >= 0.223 || x <= -0.27 || y >= 0.02)
            assert.equal(q[i + 1], p[i + 1], key);
          if (x >= 0.223 || x <= -0.27) assert.equal(q[i + 2], p[i + 2], key);
          assert.ok(
            Math.abs(Math.hypot(n[i], n[i + 1], n[i + 2]) - 1) < 1e-5,
            key,
          );
          if (Math.abs(x) < 0.1) {
            lift = Math.max(lift, (q[i + 1] - p[i + 1]) / scale);
            narrow = Math.max(
              narrow,
              (Math.abs(p[i + 2]) - Math.abs(q[i + 2])) / scale,
            );
          }
        }
        assert.ok(lift > 0.015 && narrow > 0.008, key + " " + [lift, narrow]);
        fit(0.5);
        const mid = mesh.getPositionData(false, true);
        for (let i = 0; i < p.length; i++)
          assert.ok(Math.abs(mid[i] - (p[i] + q[i]) / 2) < 1e-6, key);
        fit(0);
        assert.equal(mesh.morphTargetManager, null);
        assert.deepEqual(mesh.getVerticesData("position"), p);
        a.dispose();
        rig.dispose();
        assert.equal(scene.morphTargetManagers.length, 0);
      }
    }
  } finally {
    scene.dispose();
    engine.dispose();
  }
});

import raptors from "../src/raptors.json" with { type: "json" };
test("猛禽三階換羽和遺傳羽色不能染到眼、喙或趾爪，幼羽末端保留淡斑", async () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  try {
    for (const [species, { asset }] of Object.entries(raptors))
      for (const lod of ["", "-mid", "-far"]) {
        const key = asset + lod;
        const rig = await LoadAssetContainerAsync(
          new Uint8Array(fs.readFileSync("public/" + key + ".glb")),
          scene,
          { pluginExtension: ".glb" },
        );
        const a = rig.instantiateModelsToScene(),
          mesh = a.rootNodes[0].getChildMeshes().find((m) => m.skeleton);
        const uv = mesh.getVerticesData("uv"),
          original = mesh.getVerticesData("color"),
          stride = (original.length * 2) / uv.length;
        const bare = [],
          tips = [];
        for (let i = 0; i < uv.length / 2; i++) {
          if (
            Math.abs(uv[i * 2] - 0.006) < 1e-4 &&
            Math.abs(uv[i * 2 + 1] - 0.988) < 1e-4
          )
            bare.push(i);
          if (uv[i * 2] > 0.501 && uv[i * 2 + 1] < 0.01) tips.push(i);
        }
        assert.ok(
          bare.length > 100 && tips.length > 50,
          key + " " + [bare.length, tips.length],
        );
        for (const variant of [0, 1, 2]) {
          const inst = rig.instantiateModelsToScene(),
            bird = inst.rootNodes[0].getChildMeshes().find((m) => m.skeleton);
          const paint = coat(bird, species, variant);
          for (const weight of [1, 0.3, 0]) {
            paint(weight);
            const rgba = bird.getVerticesData("color"),
              channels = (rgba.length * 2) / uv.length;
            for (const i of bare)
              for (let k = 0; k < 3; k++)
                assert.ok(
                  Math.abs(rgba[channels * i + k] - original[stride * i + k]) <
                    0.00002,
                  key + " neutral",
                );
            if (variant === 0 && weight === 1)
              assert.ok(
                tips.some(
                  (i) => rgba[channels * i] > original[stride * i] + 0.05,
                ),
                key + " tips",
              );
          }
          const adult = bird.getVerticesData("color");
          const width = adult.length * 2 / uv.length;
          paint(0, 0, true);
          const old = bird.getVerticesData("color");
          const positions = bird.getVerticesData("position");
          const unchanged = new Set(bare);
          let changed = 0;
          for (let i = 0; i < uv.length / 2; i++) {
            const delta = Math.abs(old[4*i] - adult[width*i]);
            if (unchanged.has(i) || positions[3*i] < 0)
              assert.ok(delta < .00002, key + " beak, feet or tail");
            if (delta > .03) changed++;
          }
          assert.ok(changed > 20, key + " missing senior feather pattern " + changed);
          paint(0);
          assert.deepEqual(bird.getVerticesData("color"), adult);
          inst.dispose();
        }
        a.dispose();
        rig.dispose();
      }
  } finally {
    scene.dispose();
    engine.dispose();
  }
});

test("即使遠距不掛貼圖，猛禽仍須保留換羽用的 UV 分區", () => {
  const file = "public/kite-far.glb",
    raw = fs.readFileSync(file);
  const g = JSON.parse(raw.subarray(20, 20 + raw.readUInt32LE(12)));
  checkSkin(raw, g, file);
  const attr = g.accessors[g.meshes[0].primitives[0].attributes.TEXCOORD_0];
  const view = g.bufferViews[attr.bufferView];
  const start =
    28 + raw.readUInt32LE(12) + (view.byteOffset ?? 0) + (attr.byteOffset ?? 0);
  for (let i = 0; i < attr.count; i++)
    raw.writeFloatLE(0.25, start + i * (view.byteStride ?? 8));
  assert.throws(() => checkSkin(raw, g, file), /neutral or distal vane/);
});

test("魚鰓蓋左右誤綁與漏綁，即使骨數及權重和正確亦拒收", () => {
  for (const [asset, profile] of [
    ["koi", undefined],
    ...carpProfiles.map(p => [p.asset,p]),
    ...Object.values(salmonids).map((p) => [p.asset, p]),
  ]) {
    for (const suffix of ["", "-mid", "-far"]) {
      const file = "public/" + asset + suffix + ".glb";
      const bytes = fs.readFileSync(file),
        g = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)));
      checkSkin(bytes, g, file, profile);
      const node = g.nodes.find((n) => n.name === "operculum1");
      node.name = "operculum-1";
      assert.throws(() => checkSkin(bytes, g, file, profile), /operculum side/);
      node.name = "head";
      assert.throws(
        () => checkSkin(bytes, g, file, profile),
        /missing opercular margins/,
      );
    }
  }
});

import { alertPose, vigilance } from "../src/startle.ts";
import { catalog } from "../src/world.ts";
test("量產骨架實載三階 LOD，警戒關節有動作、暫停重新取樣不漂移且不扭動支撐腳", async () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  try {
    for (const [species, c] of Object.entries(catalog))
      for (const lod of ["", "-mid", "-far"]) {
        const key = c.asset + lod;
        const asset = await LoadAssetContainerAsync(
          new Uint8Array(fs.readFileSync("public/" + key + ".glb")),
          scene,
          { pluginExtension: ".glb" },
        );
        verifyClips(
          key,
          asset.animationGroups.map((g) => g.name),
        );
        const inst = asset.instantiateModelsToScene(),
          rig = inst.skeletons[0];
        const groups = inst.animationGroups;
        for (const g of groups) g.start(true, 1, g.from, g.to).pause();
        const sample = () => {
          for (const g of groups) g.goToFrame(g.from + 0.04 * (g.to - g.from));
        };
        const snapshot = () =>
          Object.fromEntries(
            rig.bones.map((b) => [
              b.name,
              b.getTransformNode().rotationQuaternion.asArray(),
            ]),
          );
        sample();
        const base = snapshot();
        const apply = () => {
          sample();
          alertPose(rig, species, 0, vigilance(species, 1, 2, 0.7, 1.1));
          return snapshot();
        };
        const once = apply(),
          again = apply();
        let moving = 0;
        for (const [name, q] of Object.entries(once)) {
          const delta = (other) =>
            Math.hypot(...q.map((v, i) => v - other[name][i]));
          assert.ok(delta(again) < 1e-5, key + " drift " + name);
          if (delta(base) > 0.001) {
            moving++;
            assert.doesNotMatch(name, /foot|leg|toe|ankle|wing/i, key);
          }
        }
        assert.ok(moving >= 3, key + " missing pose channels");
        inst.dispose();
        asset.dispose();
      }
  } finally {
    scene.dispose();
    engine.dispose();
  }
});

import { proportions } from "../src/growth.ts";
test("鮭科九組 GLB 親魚色分離、展鰭不累加、取消可還原", async () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  try {
    for (const [species, p] of Object.entries(salmonids))
      for (const lod of ["", "-mid", "-far"]) {
        const key = p.asset + lod;
        const rig = await LoadAssetContainerAsync(
          new Uint8Array(fs.readFileSync("public/" + key + ".glb")),
          scene,
          { pluginExtension: ".glb" },
        );
        const make = () => {
          const instance = rig.instantiateModelsToScene();
          const mesh = instance.rootNodes[0]
            .getChildMeshes()
            .find((m) => m.skeleton);
          return {
            instance,
            mesh,
            paint: coat(mesh, species, 1),
            rgb: () => mesh.getVerticesData("color").slice(),
          };
        };
        const a = make(),
          b = make();
        a.paint(0);
        b.paint(0);
        const base = a.rgb();
        a.paint(0, 1);
        assert.notDeepEqual(a.rgb(), base, key);
        assert.deepEqual(b.rgb(), base, key);
        b.paint(0, 2);
        assert.notDeepEqual(a.rgb(), b.rgb(), key);
        const g = b.mesh.geometry;
        b.paint(0, 2);
        assert.equal(b.mesh.geometry, g);
        if (species === "北極茴魚") {
          const rig = b.mesh.skeleton,
            fit = proportions(rig, species);
          const ray = rig.bones
            .find((b) => b.name === "dorsal_6")
            .getTransformNode();
          fit(0, 0.14);
          fit(0, 0.14);
          assert.ok(Math.abs(ray.scaling.y - 1.14) < 0.00001);
          fit(0);
          assert.equal(ray.scaling.y, 1);
        }
        a.paint(0);
        b.paint(0);
        assert.deepEqual(a.rgb(), base, key);
        assert.equal(a.mesh.geometry, b.mesh.geometry);
        a.instance.dispose();
        b.instance.dispose();
        rig.dispose();
      }
  } finally {
    scene.dispose();
    engine.dispose();
  }
});

import { landing } from "../tools/landing.mjs";
test("猛禽三階 GLB 兩足蹬地和收翼期間接地，中段確實收足", async () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  try {
    for (const p of Object.values(raptors))
      for (const lod of ["", "-mid", "-far"]) {
        const samples = await landing(scene, p, lod);
        for (const { phase, feet } of samples)
          for (const [side, foot] of feet.entries()) {
            const key =
              p.asset +
              lod +
              " " +
              phase +
              " " +
              side +
              " " +
              JSON.stringify(foot);
            if (phase >= 0.32 && phase <= 0.68)
              assert.ok(foot.low > p.span * 0.18, key);
            else {
              const rest = samples[0].feet[side];
              assert.ok(Math.abs(foot.low) < 0.018, key);
              assert.ok(
                Math.hypot(foot.x - rest.x, foot.z - rest.z) < 0.015,
                key,
              );
            }
          }
      }
  } finally {
    scene.dispose();
    engine.dispose();
  }
});

test("幼駒和六種幼魚三階 LOD 保留眼鼻、口部及中性圖集，成長後可還原", async () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  try {
    for (const [species, { asset }] of Object.entries({
      ...salmonids,
      ...cyprinids,
      錦鯉: { asset: "koi" },
      普氏野馬: { asset: "takhi" },
    })) {
      const horse = asset === "takhi";
      const [u, v] = horse ? [0.015, 0.03] : [0.985, 0.5];
      for (const suffix of ["", "-mid", "-far"]) {
        const key = asset + suffix;
        const rig = await LoadAssetContainerAsync(
          new Uint8Array(fs.readFileSync("public/" + key + ".glb")),
          scene,
          { pluginExtension: ".glb" },
        );
        const base = rig.meshes.find((m) => m.skeleton),
          uv = base.getVerticesData("uv"),
          pos = base.getVerticesData("position"),
          original = base.getVerticesData("color");
        assert.ok(uv, key);
        const stride = (original.length * 2) / uv.length,
          protectedIds = [];
        for (let i = 0; i < uv.length / 2; i++)
          if (
            Math.abs(uv[i * 2] - u) < 1e-4 &&
            Math.abs(uv[i * 2 + 1] - v) < 1e-4
          )
            protectedIds.push(i);
        assert.ok(protectedIds.length > 300, key);
        for (const variant of [0, 1, 2]) {
          const instance = rig.instantiateModelsToScene(),
            mesh = instance.rootNodes[0]
              .getChildMeshes()
              .find((m) => m.skeleton);
          const paint = coat(mesh, species, variant);
          const layers = [];
          for (const age of [1, 0.31, 0]) {
            paint(age);
            const color = mesh.getVerticesData("color"),
              channels = (color.length * 2) / uv.length;
            for (const i of protectedIds)
              for (let k = 0; k < 3; k++)
                assert.ok(
                  Math.abs(color[i * channels + k] - original[i * stride + k]) <
                    0.00002,
                  key + " neutral " + i,
                );
            if (!variant)
              layers.push(
                Array.from(
                  { length: uv.length / 2 },
                  (_, i) => color[i * channels],
                ),
              );
          }
          if (!variant) {
            const [young, sub, adult] = layers;
            let changed = 0;
            for (let i = 0; i < young.length; i++) {
              if (Math.abs(young[i] - adult[i]) > 0.06) changed++;
              assert.ok(
                Math.abs(sub[i] - adult[i] - 0.44 * (young[i] - adult[i])) <
                  0.00003 || young[i] > 0.9999,
                key + " intermediate",
              );
            }
            assert.ok(changed > 20, key + " visible coat " + changed);
            assert.equal(mesh.geometry, base.geometry);
            if (horse) {
              const fit = development(mesh, species);
              fit(1);
              const q = mesh.morphTargetManager.getTarget(0).getPositions();
              let brush = 0,
                bridge = 0;
              for (let i = 0; i < pos.length; i += 3) {
                if (pos[i] < -1.44 && Math.abs(pos[i + 2]) > 0.02) {
                  assert.ok(Math.abs(q[i + 2]) < Math.abs(pos[i + 2]) * 0.65);
                  brush++;
                }
                if (
                  pos[i] > 1.34 &&
                  pos[i] < 1.38 &&
                  Math.abs(pos[i + 2]) > 0.03
                ) {
                  assert.ok(Math.abs(q[i + 2]) < Math.abs(pos[i + 2]) * 0.91);
                  bridge++;
                }
              }
              assert.ok(
                brush > 10 && bridge > 2,
                key + " brush and bridge " + [brush, bridge],
              );
            }
          }
          instance.dispose();
        }
        rig.dispose();
      }
    }
  } finally {
    scene.dispose();
    engine.dispose();
  }
});

test("鮭科幼斑沿物種體長分布，兩側保留獨立輪廓且不跨入鰓蓋或尾鰭", () => {
  for (const [species, expected] of [
    ["虹鱒", 10],
    ["北極紅點鮭", 8],
    ["北極茴魚", 11],
  ]) {
    const fish = salmonids[species],
      scale = fish.length / 0.789;
    const sides = [-1, 1].map((side) => {
      let count = 0,
        dark = false;
      const reds = [];
      for (let k = -320; k <= 330; k++) {
        const x = k / 1000;
        const [r] = mark(species, x * scale, 0, side * 0.05 * scale, 1, 1, 1);
        if (x >= fish.cranium.gill || x <= -0.27) assert.equal(r, 1);
        if (!dark && r < 0.75) count++;
        dark = r < 0.75;
        reds.push(r);
      }
      assert.equal(count, expected, species + " " + side);
      return reds;
    });
    assert.notDeepEqual(...sides);
  }
});

test("馬科與魚類匯入時拒收中性區消失或只剩中性區的遠距模型", () => {
  for (const [asset, u, v] of [
    ["takhi", 0.015, 0.03],
    ["koi", 0.985, 0.5],
    ["grayling", 0.985, 0.5],
  ]) {
    const file = "public/" + asset + "-far.glb",
      bytes = fs.readFileSync(file);
    const g = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)));
    checkSkin(bytes, g, file);
    const attr = g.accessors[g.meshes[0].primitives[0].attributes.TEXCOORD_0];
    const view = g.bufferViews[attr.bufferView];
    const start =
      28 +
      bytes.readUInt32LE(12) +
      (view.byteOffset ?? 0) +
      (attr.byteOffset ?? 0);
    for (const x of [0.25, u]) {
      for (let i = 0; i < attr.count; i++) {
        const offset = start + i * (view.byteStride ?? 8);
        bytes.writeFloatLE(x, offset);
        bytes.writeFloatLE(v, offset + 4);
      }
      assert.throws(() => checkSkin(bytes, g, file), /neutral or coat/);
    }
  }
});

import { rigContracts, verifyClips, rigContract } from "../src/fauna.ts";
import { checkPlan } from "../tools/contract.mjs";
test("跨家族製作表拒收重複、漏登、錯掛及交換物種鍵", () => {
  const rows = [...rigContracts].map(([asset, m]) => [
    m.species,
    asset,
    m.family === "sail" ? (asset === "sail" ? "river" : "permian") : m.family,
  ]);
  checkPlan(rows);
  assert.throws(() => checkPlan(rows.slice(1)), /缺少製作項目/);
  assert.throws(() => checkPlan([...rows, rows[0]]), /重複/);
  assert.throws(() => checkPlan([["赤狐", "red-fox", "equid"]]), /製作家族/);
  assert.throws(() => checkPlan([["北極狐", "red-fox", "fox"]]), /物種鍵/);
});
test("三階精度拒絕同骨數的錯誤動畫、鳥類動作順序錯誤及未登錄鍵", () => {
  for (const suffix of ["", "-mid", "-far"]) {
    assert.throws(
      () => verifyClips("kite" + suffix, ["Avian", "haast"]),
      /動作映射/,
    );
    assert.throws(
      () => verifyClips("sea-eagle" + suffix, ["sea-eagle", "Avian"]),
      /動作映射/,
    );
    assert.throws(() => rigContract("absent" + suffix), /未登錄/);
  }
});

import { jointTree } from "../tools/rig-tree.mjs";
test("骨名與骨數未變也能辨識接錯、雙親和脫離主樹的循環", () => {
  const tree = (a,b,c) => jointTree({
    skins:[{joints:[0,1,2]}],
    nodes:[{name:"body",children:a},{name:"tail",children:b},{name:"fin",children:c}]
  }, "fixture");
  assert.notDeepEqual(tree([1],[2]),tree([1,2]));
  assert.throws(()=>tree([1,2],[2]), /multiple parents/);
  assert.throws(()=>tree([],[2],[1]), /cycle/);
  assert.throws(()=>tree([1]), /one root/);
});

import { rigUrls, readRigUrls } from "../tools/rig-urls.mjs";
test("全庫模型內容版本逐階獨立，換一個中景只改一個網址", () => {
  const index = JSON.parse(fs.readFileSync("docs/build-inputs.json"));
  const actual = readRigUrls(true);
  assert.equal(Object.keys(actual).length, Object.keys(index).length * 3);
  const base = "https://example.invalid/Big-real-6.3-animal-zoo/";
  for (const [id,path] of Object.entries(actual)) {
    const url = new URL(path,base);
    assert.equal(url.pathname, "/Big-real-6.3-animal-zoo/"+id+".glb");
    assert.match(url.search,/^\?v=[0-9a-f]{16}$/);
  }
  index.koi.source = "changed source with same output";
  assert.deepEqual(rigUrls(index),actual);
  index.koi.outputs["koi-mid.glb"] = createHash("sha256").update("simulated re-export").digest("hex");
  const updated = rigUrls(index);
  assert.deepEqual(Object.keys(actual).filter(k=>actual[k]!==updated[k]),["koi-mid"]);
  assert.throws(()=>rigUrls({koi:index.koi},f=>fs.readFileSync("public/"+f)),/koi-mid.glb/);
  delete index.koi.outputs["koi-mid.glb"];
  assert.throws(()=>rigUrls(index), /koi/);
});

import { checkSpineAction } from "../tools/spine-action.mjs";
test("低伏四足母版三階動作一致，攔截頸骨錯接與凍結的下顎", () => {
  for (const [asset, { family }] of rigContracts) {
    if (!["river", "sail", "permian"].includes(family)) continue;
    let near;
    for (const suffix of ["", "-mid", "-far"]) {
      const file = asset + suffix + ".glb",
        data = fs.readFileSync("public/" + file);
      const model = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)));
      const tree = jointTree(model, file);
      const cycles = checkSpineAction(data, model, tree, family, file);
      near ??= cycles;
      assert.deepEqual(cycles, near, file);
      if (suffix !== "-far") continue;
      if (family === "permian") {
        assert.throws(
          () =>
            checkSpineAction(
              data,
              model,
              { ...tree, head: "body" },
              family,
              file,
            ),
          /parent roles/,
        );
      }
      const a = model.animations[0];
      const c = a.channels.find(
        (c) =>
          model.nodes[c.target.node].name === "mandible" &&
          c.target.path === "rotation",
      );
      const acc = model.accessors[a.samplers[c.sampler].output],
        v = model.bufferViews[acc.bufferView];
      const start =
        28 +
        data.readUInt32LE(12) +
        (v.byteOffset ?? 0) +
        (acc.byteOffset ?? 0);
      const stride = v.byteStride ?? 16;
      for (let i = 151; i <= 198; i++)
        data.copy(
          data,
          start + i * stride,
          start + 150 * stride,
          start + 150 * stride + 16,
        );
      assert.throws(
        () => checkSpineAction(data, model, tree, family, file),
        /bite/,
      );
    }
  }
});

test("四種鱷類三階吻寬符合模型參數，拒絕相同骨架錯配", () => {
  const specs = JSON.parse(fs.readFileSync("tools/crocodilians.json","utf8"));
  for(const asset of ["alligator","freshie","cuban","tomistoma"]){
    for(const lod of ["","-mid","-far"]){
      const name=asset+lod+".glb";
      const bytes=fs.readFileSync("public/"+name);
      const model=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
      checkSkin(bytes,model,name,specs[asset]);
      const other=asset==="alligator"?"freshie":"alligator";
      assert.throws(()=>checkSkin(bytes,model,name,specs[other]),/muzzle section/);
    }
  }
});

import { pterosaurModels } from "../src/pterosaurs.ts";
import { neutralSample, neutralUV } from "../src/atlas.ts";
test("五種長尾翼龍三階高齡斑紋保留翼膜、眼、吻、爪與尾帆", async () => {
  const engine = new NullEngine(), scene = new Scene(engine);
  try {
    for (const [name,{asset,span}] of Object.entries(pterosaurModels)) {
      for(const suffix of ["","-mid","-far"]) {
        const key = asset + suffix;
        const rig = await LoadAssetContainerAsync(
          new Uint8Array(fs.readFileSync("public/" + key + ".glb")),scene,
          { pluginExtension: ".glb" },
        );
        const instance=rig.instantiateModelsToScene();
        const mesh=instance.rootNodes[0].getChildMeshes().find(m=>m.skeleton);
        const uv=mesh.getVerticesData("uv"), pos=mesh.getVerticesData("position");
        for (const variant of [0,1,2]) {
          const copy=rig.instantiateModelsToScene();
          const bird=copy.rootNodes[0].getChildMeshes().find(m=>m.skeleton);
          const paint=coat(bird,name,variant);
          paint(0);
          const adult=bird.getVerticesData("color"), width=adult.length*2/uv.length;
          paint(0,0,true);
          const senior=bird.getVerticesData("color");
          let changed=0;
          for (let i=0;i<uv.length/2;i++) {
            const u=uv[2*i], v=uv[2*i+1], x=pos[3*i]*3.5/span;
            const protectedPart=neutralSample(neutralUV.plumage,u,v)||u>=.5||x<.26||x>.87;
            let peak=0;
            for(let j=0;j<3;j++)peak=Math.max(peak,Math.abs(senior[i*4+j]-adult[i*width+j]));
            if(protectedPart)assert.ok(peak<.00002,key+" protected");
            if(peak>.03)changed++;
          }
          assert.ok(changed>20,key+" missing nape "+changed);
          paint(0);
          assert.deepEqual(bird.getVerticesData("color"),adult);
          copy.dispose();
        }
        instance.dispose();
        rig.dispose();
      }
    }
  } finally {
    scene.dispose();
    engine.dispose();
  }
});

import { reelFrame } from "../src/fauna.ts";
import { verifyReel } from "../tools/lint.mjs";
test("量產拒絕零起點錯套到第 1 幀起始的錦鯉骨架", () => {
  verifyReel(g, rigContract("koi").reel, file);
  assert.throws(() => verifyReel(g, [0, 249, 24], file), /時間軸/);
  assert.throws(() => verifyReel(g, [1, 248, 24], file), /時間軸/);
});
test("三階骨架使用原始 GLB 二進位時間，補零不吞掉動作起點", () => {
  for (const [asset, { reel, domain }] of rigContracts) {
    if (domain === "飛行") continue;
    for (const suffix of ["", "-mid", "-far"]) {
      const name = asset + suffix;
      const bytes = fs.readFileSync("public/" + name + ".glb");
      const size = bytes.readUInt32LE(12);
      const model = JSON.parse(bytes.subarray(20, 20 + size));
      const times = model.animations[0].samplers.map(({ input }) => {
        const a = model.accessors[input], view = model.bufferViews[a.bufferView];
        const offset = 28 + size + (view.byteOffset ?? 0) + (a.byteOffset ?? 0);
        return [bytes.readFloatLE(offset),
          bytes.readFloatLE(offset + (a.count - 1) * (view.byteStride ?? 4))];
      });
      const first = Math.min(...times.map(t => t[0]));
      const last = Math.max(...times.map(t => t[1]));
      const fps = reel[2];
      for (let action = 0; action < reel[1] - reel[0]; action += 50) {
        for (const phase of [0, 0.25, 24, 48]) {
          const offset = action + phase;
          const frame = reelFrame(reel, last * 60, offset);
          assert.ok(Math.abs((frame / 60 - first) * fps - offset) < 0.001,
            name + " " + offset);
        }
      }
    }
  }
});

import { marineModels } from "../src/ichthyosaurs.ts";
import { reefModels } from "../src/catsharks.ts";
import { isSkate } from "../src/skates.ts";
test("十八種海生換氣動物三階高齡斑紋保留腹面、鰭、眼與口腔，成年與幼年可逆",()=>
  seniorSkin(marineModels,(_name,_u,v)=>Math.abs(v-.5)>.286));

test("十種底棲魚三階高齡斑紋保留腹面與非著色區，成年與幼年可逆",()=>
  seniorSkin(reefModels,(name,u,v)=>{
    const s=(u-.003)/.95, side=Math.abs(v-.5);
    return isSkate(name) ? s<.09||s>.52||side<.07 : s<.22||s>.69||side>.24;
  }));

async function seniorSkin(models,protectedRegion,scutes=false){
  const engine=new NullEngine(), scene=new Scene(engine);
  try {
    for(const [name,{asset}] of Object.entries(models))for(const suffix of ["","-mid","-far"]){
      const key=asset+suffix;
      const rig=await LoadAssetContainerAsync(new Uint8Array(fs.readFileSync("public/"+key+".glb")),scene,{pluginExtension:".glb"});
      for(const variant of [0,1,2]){
        const copy=rig.instantiateModelsToScene();
        const mesh=copy.rootNodes[0].getChildMeshes().find(m=>m.skeleton);
        const uv=mesh.getVerticesData("uv"),pos=mesh.getVerticesData("position"),vertices=pos.length/3;
        if(!scutes||isTerrapin(name))assert.equal(uv.length,2*vertices);
        const paint=coat(mesh,name,variant);
        paint(.8);
        const juvenile=mesh.getVerticesData("color");
        paint(0);
        const adult=mesh.getVerticesData("color"), stride=adult.length/vertices;
        paint(0,0,true);
        const old=mesh.getVerticesData("color");
        let changed=0,anatomy=0;
        for(let i=0;i<vertices;i++){
          const u=uv?.[2*i],v=uv?.[2*i+1];
          const bare=scutes?(isTerrapin(name)?neutralSample(neutralUV.plumage,u,v):pos[i*3]>.88):neutralSample(neutralUV.fish,u,v);
          if(bare)anatomy++;
          let delta=0;
          for(let c=0;c<3;c++)delta=Math.max(delta,Math.abs(old[i*4+c]-adult[i*stride+c]));
          if(bare||protectedRegion(name,u,v,pos[i*3+1],pos[i*3],pos[i*3+2]))assert.ok(delta<.00002,key+" protected");
          if(delta>.025)changed++;
        }
        assert.ok(anatomy && changed>20,key+" changed="+changed+" neutral="+anatomy);
        paint(.8,0,true);
        assert.deepEqual(mesh.getVerticesData("color"),juvenile);
        paint(0);
        assert.deepEqual(mesh.getVerticesData("color"),adult);
        copy.dispose();
      }
      rig.dispose();
    }
  }finally{scene.dispose();engine.dispose()}
}

import {freshwaterModels} from "../src/freshwaterAge.ts";
test("九種淡水魚三階老年鱗紋不覆蓋腹側、鰭、眼與口部，還原幼年和成年",()=>
  seniorSkin(freshwaterModels,(_name,u,v,y)=>u<.16||u>.7||v<.515||v>.985||y<-.005));

import {scuteModels} from "../src/scuteAge.ts";
import {isTerrapin} from "../src/terrapins.ts";
test("五種淡水龜與五種鱷類三階老年背甲保留頭足、腹部與幼年色",()=>
 seniorSkin(scuteModels,(name,u,v,y,x,z)=>isTerrapin(name)
   ? u<.02||u>.486||v<.007||v>.948
   : x<-.92||x>.68||y<.43||Math.abs(z)>.25,true));
