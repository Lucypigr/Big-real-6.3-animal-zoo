import { neutralUV, neutralSample } from "../src/atlas.ts";
import { isGrazer } from "../src/equids.ts";
import { isDenMammal } from "../src/foxes.ts";
import { isTerrapin } from "../src/terrapins.ts";
import { isBeakedGrazer } from "../src/ceratopsians.ts";
import { isDromaeosaur } from "../src/dromaeosaurs.ts";
import { isBenthos } from "../src/catsharks.ts";
import { isAirBreather } from "../src/ichthyosaurs.ts";
import { isPercid, isSalmonid } from "../src/school.ts";
import {
  NullEngine,
  Scene,
  LoadAssetContainerAsync,
  Logger,
} from "@babylonjs/core";
import "@babylonjs/loaders/glTF/index.js";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { coat } from "../src/markings.ts";
import { catalog } from "../src/world.ts";
import { tint } from "../src/pigment.ts";
import { mark } from "../src/markings.ts";
Logger.LogLevels = Logger.ErrorLogLevel;
const engine = new NullEngine(),
  scene = new Scene(engine);
const rows = [];
for (const [s, { asset }] of Object.entries(catalog))
  for (const lod of ["", "-mid", "-far"]) {
    const file = asset + lod + ".glb";
    const rig = await LoadAssetContainerAsync(
      new Uint8Array(readFileSync("public/" + file)),
      scene,
      { pluginExtension: ".glb" },
    );
    const src = rig.meshes.find((m) => m.skeleton).geometry,
      vertices = src.getTotalVertices();
    const buffers = (g) =>
      g
        .getVerticesDataKinds()
        .filter((k) => !k.endsWith("0"))
        .map((k) => g.getVertexBuffer(k));
    const base = new Set(buffers(src).map((v) => v.getWrapperBuffer()));
    const pos = src.getVerticesData("position"),
      colors = src.getVerticesData("color", true, true);
    const idx = src.getIndices();
    const uv = src.getVerticesData("uv");
    const swatch = isGrazer(s) || isDenMammal(s) ? neutralUV.equid :
      catalog[s].domain === "飛行" || isTerrapin(s) || isBeakedGrazer(s) || isDromaeosaur(s) ? neutralUV.plumage :
      s === "錦鯉" || isSalmonid(s) || isPercid(s) || isBenthos(s) || isAirBreather(s) ? neutralUV.fish : null;
    let maxError = 0;
    const bytes = [];
    const instances = [];
    for (const pattern of [0, 1, 2])
      for (const age of [0, 0.35, 1]) {
        if (!pattern && !age) continue;
        const instance = rig.instantiateModelsToScene();
        instances.push(instance);
        const mesh = instance.rootNodes[0]
          .getChildMeshes()
          .find((m) => m.skeleton);
        coat(mesh, s, pattern)(age);
        const g = mesh.geometry;
        assert.equal(g.getTotalVertices(), vertices);
        assert.deepEqual(g.getIndices(), idx);
        const vb = buffers(g);
        let size = idx.length * (vertices > 65535 ? 4 : 2);
        for (const v of vb) {
          const k = v.getKind();
          if (k !== "color") {
            assert.deepEqual(g.getVerticesData(k), src.getVerticesData(k));
            if (!process.env.BASELINE)
              assert.equal(
                v.getWrapperBuffer(),
                src.getVertexBuffer(k).getWrapperBuffer(),
              );
          }
          if (!base.has(v.getWrapperBuffer())) size += vertices * v.byteStride;
        }
        bytes.push(size);
        const out = g.getVerticesData("color");
        for (let i = 0; i < vertices; i++) {
          const channels = colors.length / vertices;
          const j = i * channels;
          const p = [pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]];
          const rgb = [colors[j], colors[j + 1], colors[j + 2]];
          const u = uv?.[2*i] ?? 0, v = uv?.[2*i+1] ?? 0;
          const bare = swatch && neutralSample(swatch,u,v);
          const young = age && !bare ? mark(s, ...p, ...rgb, u, v) : rgb;
          const w = age === 0.35 ? 0.44 : 1;
          const ref = bare ? rgb : tint(
            s,
            pattern,
            ...p,
            ...rgb.map((v, k) => v + w * (young[k] - v)),
          );
          const dest = (i * out.length) / vertices;
          if (out.length === 4 * vertices)
            assert.equal(out[dest + 3], channels === 4 ? colors[j + 3] : 1);
          for (let k = 0; k < 3; k++)
            maxError = Math.max(
              maxError,
              Math.abs(out[dest + k] - Math.min(1, Math.max(0,ref[k]))),
            );
        }
        assert.ok(maxError <= 0.5 / 65535 + 1e-7, file + " " + maxError);
      }
    assert.equal(new Set(bytes).size, 1);
    for (const instance of instances.reverse()) instance.dispose();
    assert.deepEqual(src.getVerticesData("color"), colors);
    for (const vb of buffers(src)) assert.ok(!vb.isDisposed);
    rows.push({
      file,
      vertices,
      indices: idx.length,
      variantBytes: bytes[0],
      maxError,
    });
    rig.dispose();
  }
scene.dispose();
engine.dispose();
console.log(JSON.stringify(rows, null, 2));
