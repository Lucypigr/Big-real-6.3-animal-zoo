import { checkSpineAction } from "./spine-action.mjs";
import { jointTree } from "./rig-tree.mjs";
import { rigContract, rigContracts, verifyClips } from "../src/fauna.ts";
import { checkSkin } from "./skin-check.mjs";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
const stock = JSON.parse(fs.readFileSync("src/salmonids.json", "utf8"));
const shapes = JSON.parse(fs.readFileSync("tools/percids.json", "utf8"));
const percids = Object.values(
  JSON.parse(fs.readFileSync("src/percids.json", "utf8")).species,
).map((p) => ({ ...p, ...shapes[p.asset] }));
const sharks = Object.values(
  JSON.parse(fs.readFileSync("src/catsharks.json", "utf8")).species,
);
const crocShapes = JSON.parse(fs.readFileSync("tools/crocodilians.json","utf8"));
const carpShapes = JSON.parse(fs.readFileSync("tools/cyprinids.json","utf8"));
const extra = [
  ...Object.values(JSON.parse(fs.readFileSync("src/cyprinids.json","utf8"))).map(p=>({...p,...carpShapes[p.asset]})),
  ...Object.values(JSON.parse(fs.readFileSync("src/hadrosaurs.json", "utf8")).species),
  ...Object.values(JSON.parse(fs.readFileSync("src/ankylosaurs.json", "utf8")).species),
  ...Object.values(JSON.parse(fs.readFileSync("src/skates.json","utf8")).species),
  ...Object.values(JSON.parse(fs.readFileSync("src/cetaceans.json", "utf8")).species),
  ...Object.values(JSON.parse(fs.readFileSync("src/mosasaurs.json", "utf8")).species),
  ...Object.values(JSON.parse(fs.readFileSync("src/plesiosaurs.json", "utf8")).species),
  ...Object.values(JSON.parse(fs.readFileSync("src/dromaeosaurs.json", "utf8")).species),
  ...Object.values(JSON.parse(fs.readFileSync("src/stegosaurs.json", "utf8")).species),
  ...Object.values(JSON.parse(fs.readFileSync("src/ceratopsians.json", "utf8")).species),
  ...Object.values(
    JSON.parse(fs.readFileSync("src/terrapins.json", "utf8")).species,
  ),
  ...Object.values(stock),
  ...percids,
  ...sharks,
  ...Object.values(
    JSON.parse(fs.readFileSync("src/ichthyosaurs.json", "utf8")).species,
  ),
];
const birds = [
  ...Object.values(
    JSON.parse(fs.readFileSync("src/pterosaurs.json", "utf8")).species,
  ),
  ...Object.values(JSON.parse(fs.readFileSync("src/raptors.json", "utf8"))),
];
function inspect(file, dir, trees) {
  const key = file.replace(/\.glb$/, "");
  const contract = rigContract(key);
  const asset = key.replace(/-(mid|far)$/, "");
  const bird = birds.find((e) => e.asset === asset);
  const p = extra.find((e) => e.asset === asset);
  const raw = fs.readFileSync(dir + "/" + file);
  assert.equal(raw.readUInt32LE(), 0x46546c67);
  assert.equal(raw.readUInt32LE(8), raw.length);
  const g = JSON.parse(raw.subarray(20, 20 + raw.readUInt32LE(12)));
  trees.set(file, jointTree(g, file));
  checkSkin(raw, g, file, crocShapes[asset] ?? p);
  const bones = g.skins[0].joints.map((j) => g.nodes[j].name);
  const head = bones.indexOf("head");
  assert.ok(
    head >= 0 && bones.lastIndexOf("head") === head,
    file + " needs one head anchor",
  );
  const clips = g.animations.map((anim) => anim.name);
  assert.ok(clips.length);
  verifyClips(key, clips);
  verifyReel(g,contract.reel,file);
  if (contract.family === "terrapin") {
    const a = g.animations[0];
    assert.ok(
      Math.abs(g.accessors[a.samplers[0].input].max[0] - 248 / 30) < 0.001,
      file,
    );
    for (const name of [
      "neck0",
      "neck1",
      "neck2",
      "mandible",
      ...["fore1", "fore-1", "hind1", "hind-1"].flatMap((n) => [
        n + "Foot",
        n + "Inner",
        n + "Outer",
      ]),
    ]) {
      const id = g.skins[0].joints[bones.indexOf(name)];
      assert.ok(
        id !== undefined && a.channels.some((c) => c.target.node === id),
        file + " missing " + name,
      );
    }
  }
  if (contract.family === "hadrosaur") {
    const a=g.animations[0];
    assert.ok(Math.abs(g.accessors[a.samplers[0].input].max[0]-248/30)<.001,file);
    for(const name of ["crest","tail9","fore1Fifth","fore-1Fifth","hind1Hock","hind-1Hock","mandible","cervical","nape","atlas","scapula_L","scapula_R",...["fore1","fore-1","hind1","hind-1"].map(n=>n+"Digits")]){
      const id=g.skins[0].joints[bones.indexOf(name)];
      assert.ok(id!==undefined && a.channels.some(c=>c.target.node===id),file+" missing "+name);
    }
  }
  if (contract.family === "ankylosaur") {
    const a=g.animations[0];
    assert.ok(Math.abs(g.accessors[a.samplers[0].input].max[0]-248/30)<.001,file);
    for(const name of ["club","handle","tail4","yoke_L","yoke_R","squamosal_L","squamosal_R","mandible","cervical","nape","atlas","scapula_L","scapula_R",...["fore1","fore-1","hind1","hind-1"].map(n=>n+"Digits")]){
      const id=g.skins[0].joints[bones.indexOf(name)];
      assert.ok(id!==undefined && a.channels.some(c=>c.target.node===id),file+" missing "+name);
    }
  }
  if (contract.family === "stegosaur") {
    const a=g.animations[0];
    assert.ok(Math.abs(g.accessors[a.samplers[0].input].max[0]-248/30)<.001,file);
    for(const name of ["cervical","nape","atlas","scapula_L","scapula_R","tail7","mandible",...["fore1","fore-1","hind1","hind-1"].map(n=>n+"Digits")]){
      const id=g.skins[0].joints[bones.indexOf(name)];
      assert.ok(id!==undefined && a.channels.some(c=>c.target.node===id),file+" missing "+name);
    }
  }
  if (contract.family === "ceratopsian") {
    const a=g.animations[0];
    assert.ok(Math.abs(g.accessors[a.samplers[0].input].max[0]-248/30)<.001,file);
    for(const name of ["nape","atlas","squamosal_L","squamosal_R","tail4","mandible",...["fore1","fore-1","hind1","hind-1"].map(n=>n+"Digits")]){
      const id=g.skins[0].joints[bones.indexOf(name)];
      assert.ok(id!==undefined && a.channels.some(c=>c.target.node===id),file+" missing "+name);
    }
  }
  if (contract.family === "dromaeosaur") {
    const a=g.animations[0];
    assert.ok(Math.abs(g.accessors[a.samplers[0].input].max[0]-248/30)<.001,file);
    for(const name of ["nape","atlas","axis","thorax","quills_L","quills_R","tail5","mandible",...["hind1","hind-1"].flatMap(n=>[n+"Digits",n+"Foot",n+"Metatarsus",n+"Sickle"])]){
      const id=g.skins[0].joints[bones.indexOf(name)];
      assert.ok(id!==undefined && a.channels.some(c=>c.target.node===id),file+" missing "+name);
    }
  }
  if (contract.family === "permian") assert.ok(bones.includes("cervical"));
  if (["river","sail","permian"].includes(contract.family)) checkSpineAction(raw,g,trees.get(file),contract.family,file);
  const primate = contract.family === "primate";
  const sauropod = contract.family === "sauropod";
  const elephant = contract.family === "elephant";
  const bear = contract.family === "bear";
  const cat = contract.family === "felid";
  if (cat) {
    for (const joint of ["mystacial_l","mystacial_r","tail_5","tail_6","tail_7","tail_8"]) {
      const index=g.skins[0].joints[bones.indexOf(joint)];
      assert.ok(index!==undefined && g.animations[0].channels.some(c=>c.target.node===index && c.target.path==="rotation"),file+" missing "+joint);
    }
  }
  const fox = cat || contract.family === "fox",
    deer = contract.family === "cervid",
    bovid = contract.family === "bovid",
    horse = contract.family === "equid" || deer || bovid,
    fish = contract.domain === "水生";
  assert.equal(bones.length, contract.bones);
  if (bovid) assert.ok(bones.includes("tail_6"));
  if (deer || bovid)
    for (const side of ["l", "r"]) {
      assert.ok(bones.includes((bovid ? "horn_" : "antler_") + side));
      for (const foot of ["front_leg_foot", "back_leg_toe"])
        for (const digit of bovid ? ["II","III","IV","V"] : ["III", "IV"])
          assert.ok(bones.includes([foot, side, digit].join("_")));
    }
  if (primate) {
    const a=g.animations[0], span=g.accessors[a.samplers[0].input];
    assert.ok(Math.abs(span.max[0]-span.min[0]-298/30)<.001,file);
    const digits=["fore1","fore-1","hind1","hind-1"].flatMap(l=>Array.from({length:5},(_,k)=>l+"Digit"+k));
    for(const joint of ["head","mouth","spine_6",...digits,...Array.from({length:8},(_,j)=>"tail_"+(j+1))]){
      const node=g.skins[0].joints[bones.indexOf(joint)];
      assert.ok(node!==undefined && a.channels.some(c=>c.target.node===node),file+" "+joint);
    }
  } else if (sauropod) {
    const a=g.animations[0], span=g.accessors[a.samplers[0].input];
    assert.ok(Math.abs(span.max[0]-span.min[0]-248/30)<.001,file);
    for(const joint of ["head","mouth",...Array.from({length:12},(_,j)=>"neck_"+j),...Array.from({length:16},(_,j)=>"tail_"+(j+1))]){
      const node=g.skins[0].joints[bones.indexOf(joint)];
      assert.ok(node!==undefined && a.channels.some(c=>c.target.node===node),file+" "+joint);
    }
  } else if (elephant) {
    const a=g.animations[0], span=g.accessors[a.samplers[0].input];
    assert.ok(Math.abs(span.max[0]-span.min[0]-248/30)<.001,file);
    for(const joint of ["head","mouth","nose","tusk_l","tusk_r","ear_1_l","ear_1_r","ear_2_l","ear_2_r","tail_4",...Array.from({length:12},(_,j)=>"trunk"+j),...["fore1","fore-1","hind1","hind-1"].map(l=>l+"Heel")]){
      const node=g.skins[0].joints[bones.indexOf(joint)];
      assert.ok(node!==undefined && a.channels.some(c=>c.target.node===node),file+" "+joint);
    }
  } else if (bear) {
    const a = g.animations[0], span=g.accessors[a.samplers[0].input];
    assert.ok(Math.abs(span.max[0]-span.min[0]-248/30)<.001,file);
    for(const limb of ["fore1","fore-1","hind1","hind-1"]) {
      for(const tag of ["Girdle","Upper","Lower","Heel","Foot","Digit0","Digit1","Digit2","Digit3","Digit4"]) {
        const node = g.skins[0].joints[bones.indexOf(limb+tag)];
        assert.ok(node!==undefined && a.channels.some(c=>c.target.node===node),file+" "+limb+tag);
      }
    }
    for(const joint of ["mouth","head","nose","tail_1","spine_5","ear_1_l","ear_1_r"])assert.ok(bones.includes(joint));
  } else if (horse || fox) {
    for (const joint of [
      "tail_4",
      "nose",
      ...(fox
        ? [
            "spine_5",
            "ear_2_l",
            "ear_2_r",
            "mouth",
            "front_leg_tip_l",
            "front_leg_tip_r",
            "back_leg_tip_l",
            "back_leg_tip_r",
          ]
        : [
            "front_leg_leaf_l",
            "front_leg_leaf_r",
            "back_leg_leaf_l",
            "back_leg_leaf_r",
          ]),
    ])
      assert.ok(bones.includes(joint));
    assert.equal(clips.length, 1);
    const t = g.accessors[g.animations[0].samplers[0].input];
    assert.ok(Math.abs(t.max[0] - t.min[0] - (cat ? 298 : 248) / 30) < 0.001);
  } else if (contract.family === "pterosaur") {
    assert.equal(g.animations.length, 1, file);
    const a = g.animations[0];
    assert.ok(
      Math.abs(g.accessors[a.samplers[0].input].max[0] - 172 / 24) < 0.001,
      file,
    );
    for (const side of ["_L", "_R"])
      for (const joint of [
        "manus",
        "wing_tip",
        "wing_3",
        "web_3",
        "web_6",
        "Toes",
        "Foot",
      ]) {
        const id = g.skins[0].joints[bones.indexOf(joint + side)];
        assert.ok(
          id !== undefined && a.channels.some((c) => c.target.node === id),
          file + " missing " + joint + side,
        );
      }
  } else if (bird) {
    assert.ok(bones.includes("wing_tip_R") && bones.includes("wing_tip_L"));
    assert.equal(g.animations.length, 2);
    assert.ok(
      g.animations.some((a) =>
        a.channels.some((c) => c.target.path === "weights"),
      ),
    );
    for (const a of g.animations)
      assert.ok(
        Math.abs(g.accessors[a.samplers[0].input].max[0] - 172 / 24) < 0.001,
      );
  } else if (fish) {
    const shark = contract.family === "catshark";
    const marine = contract.family === "ichthyosaur";
    const paddle = contract.family === "plesiosaur";
    const mosasaur = contract.family === "mosasaur";
    const cetacean = contract.family === "cetacean";
    const skate = contract.family === "skate";
    const motion = skate
      ? ["dentary","tip",...[-1,1].flatMap(s=>["spiracle"+s,"gills"+s,"pelvic"+s,...Array.from({length:7},(_,i)=>i===3?"pectoral"+s:"radial"+s+"_"+i).flatMap(b=>[b,b+"_tip"])])]
      : cetacean
      ? ["dentary","spiracle","sail","lumbar","caudalRoot","peduncle","caudal","fan",
          ...["pectoral1","pectoral-1"].flatMap(b=>[b,b+"_wrist",b+"_tip"]),
          "fluke1","fluke-1","fluke1_tip","fluke-1_tip"]
      : mosasaur
      ? ["dentary","atlas","neckBase","lumbar","caudalRoot","caudalMid","peduncle","caudal","fan","keel","downturn","flukeTip",
          ...["pectoral1","pectoral-1","pelvic1","pelvic-1"].flatMap(b=>[b,b+"_wrist",b+"_tip"])]
      : paddle
      ? ["dentary","caudal","fan","peduncle",...Array.from({length:6},(_,i)=>"cervical"+i),
          ...["pectoral1","pectoral-1","pelvic1","pelvic-1"].flatMap((b)=>[b,b+"_wrist",b+"_tip"])]
      : marine
      ? [
          "dentary",
          "hypocaudal",
          "epicaudal",
          "lumbar",
          "dorsal",
          ...["pectoral1", "pectoral-1", "pelvic1", "pelvic-1"].flatMap((b) => [
            b,
            b + "_tip",
          ]),
        ]
      : shark
        ? [
            "sickle",
            "rear",
            "anal",
            "dentary",
            "tip",
            "subterminal",
            "lumbar",
            "pelvic1",
            "pelvic-1",
            ...[-1, 1].flatMap((side) =>
              Array.from(
                { length: 5 },
                (_, i) => "branchial_" + side + "_" + i,
              ),
            ),
          ]
        : [
            ...(p?.split
              ? Array.from({ length: 7 }, (_, i) => "soft_" + i)
              : []),
            "operculum-1",
            "operculum1",
            ...Array.from({ length: 7 }, (_, i) => "dorsal_" + i),
          ];
    for (const bone of motion) {
      const id = g.skins[0].joints[bones.indexOf(bone)];
      assert.ok(
        id !== undefined &&
          g.animations.some((a) =>
            a.channels.some(
              (c) => c.target.node === id && c.target.path === "rotation",
            ),
          ),
        file + " missing animated " + bone,
      );
    }
    for (const joint of [
      "head",
      skate || shark || marine || paddle || mosasaur || cetacean ? "dentary" : "jaw",
      "caudal",
      "fan",
      "pectoral-1",
      "pectoral1",
    ])
      assert.ok(bones.includes(joint));
  } else assert.ok(bones.includes("mandible"));
  const primitive = g.meshes[0].primitives[0];
  for (const attr of ["POSITION", "NORMAL", "COLOR_0", "JOINTS_0", "WEIGHTS_0"])
    assert.ok(Number.isInteger(primitive.attributes[attr]));
  // Unclamped Blender float colours can wrap modulo 65536 on normalized
  // export, turning warm shoulder highlights into saturated cyan or blue.
  if (horse || fox || bear || primate || sauropod || elephant) {
    const color = g.accessors[primitive.attributes.COLOR_0];
    assert.equal(color.componentType, 5123, file);
    const view = g.bufferViews[color.bufferView];
    const base =
      28 +
      raw.readUInt32LE(12) +
      (view.byteOffset ?? 0) +
      (color.byteOffset ?? 0);
    const stride = view.byteStride ?? (color.type === "VEC4" ? 8 : 6);
    for (let i = 0; i < color.count; i++) {
      const address = base + i * stride;
      if (
        raw.readUInt16LE(address) < 4096 &&
        raw.readUInt16LE(address + 4) > 61440
      )
        throw Error(file + " wrapped coat pigment at " + i);
    }
  }
  const pos = g.accessors[primitive.attributes.POSITION];
  if (primate) assert.ok(pos.max[0]-pos.min[0]>.64 && pos.max[0]-pos.min[0]<1.11 && pos.max[1]>.371,file);
  else if (sauropod) assert.ok(pos.max[0]-pos.min[0]>10.32 && pos.max[0]-pos.min[0]<11.9 && pos.max[1]>3.5,file);
  else if (elephant) assert.ok(pos.max[0]-pos.min[0]>5.52 && pos.max[0]-pos.min[0]<6.65 && pos.max[1]>3.12,file);
  else if (bear) assert.ok(Math.abs(pos.max[0]-pos.min[0]-2.94)<.123 && pos.max[1]>1.631,file);
  else if (cat && asset === "snow-leopard")
    assert.ok(Math.abs(pos.max[0]-pos.min[0]-4)<.06 && pos.max[1]>1.54,file);
  else if (fox)
    assert.ok(
      Math.abs(pos.max[0] - pos.min[0] - 3.68) < 0.18 && pos.max[1] > 1.54,
    );
  else if (bovid)
    assert.ok(
      pos.max[0] - pos.min[0] > 2.31 &&
        pos.max[0] - pos.min[0] < 2.83 &&
        pos.max[1] > 2.31,
      file,
    );
  else if (deer)
    assert.ok(
      pos.max[0] - pos.min[0] > 2.27 &&
        pos.max[0] - pos.min[0] < 2.5 &&
        pos.max[1] > 2.21,
      file,
    );
  else if (horse)
    assert.ok(
      Math.abs(Math.max(...pos.max.map((v, i) => v - pos.min[i])) - 3.14) <
        0.16,
    );
  else if (bird) {
    assert.ok(Math.abs(pos.max[2] - pos.min[2] - bird.span) < 0.2);
  } else {
    const length = pos.max[0] - pos.min[0];
    const expected = p?.length ?? (fish ? 0.79 : 4);
    assert.ok(
      Math.abs(length - expected) < 0.15,
      file + " axial length " + length.toFixed(4) + " m, expected " + expected + " m ± 0.15 m",
    );
  }
  const near = !file.endsWith("-far.glb");
  const mat = g.materials[primitive.material];
  if (near) {
    assert.ok(Number.isInteger(primitive.attributes.TEXCOORD_0));
    for (const slot of [
      mat.pbrMetallicRoughness.baseColorTexture,
      mat.normalTexture,
      mat.pbrMetallicRoughness.metallicRoughnessTexture,
    ]) {
      const image = g.images[g.textures[slot.index].source];
      assert.ok(g.bufferViews[image.bufferView].byteLength > 0);
      {
        const start =
          28 +
          raw.readUInt32LE(12) +
          (g.bufferViews[image.bufferView].byteOffset ?? 0);
        assert.equal(image.mimeType, "image/png");
        const width =
          horse || fox || bear || primate || sauropod || elephant || bird || fish || contract.family === "terrapin" || contract.family === "hadrosaur" || contract.family === "ankylosaur" || contract.family === "stegosaur" || contract.family === "ceratopsian" || contract.family === "dromaeosaur"
            ? file.endsWith("-mid.glb")
              ? 256
              : 1024
            : file.endsWith("-mid.glb")
              ? 192
              : 384;
        assert.equal(raw.readUInt32BE(start + 16), width);
        assert.equal(
          raw.readUInt32BE(start + 20),
          horse || fox || bear || primate || sauropod || elephant || bird || fish || contract.family === "terrapin" || contract.family === "hadrosaur" || contract.family === "ankylosaur" || contract.family === "stegosaur" || contract.family === "ceratopsian" || contract.family === "dromaeosaur"
            ? width / 2
            : width,
        );
      }
    }
  }
  if (!fox && !horse && !fish && !bird && contract.family !== "dromaeosaur")
    for (const limb of ["fore1", "fore-1", "hind1", "hind-1"])
      assert.ok(bones.includes(limb + "Foot"));
  const triangles = g.accessors[primitive.indices].count / 3;
  return {
    file,
    sha256: createHash("sha256").update(raw).digest("hex"),
    size: raw.length,
    triangles,
    bones,
    clips,
  };
}
export function inspectBatch(dir) {
  const trees = new Map();
  const models = [],
    failures = [];
  function collect(label, check) {
    try {
      return check();
    } catch (e) {
      failures.push(label + " — " + e.message);
      return null;
    }
  }
  for (const name of rigContracts.keys()) {
    const all = [name + ".glb", name + "-mid.glb", name + "-far.glb"].map(
      (file) => collect(file, () => inspect(file, dir, trees)),
    );
    models.push(...all);
    const [near, mid, far] = all;
    for (const [other, limit] of [
      [mid, 0.6],
      [far, 0.25],
    ]) {
      if (!near || !other) continue;
      collect(other.file + " joint parents", () =>
        assert.deepEqual(trees.get(other.file), trees.get(near.file)),
      );
      for (const field of ["bones", "clips"])
        collect(other.file + " " + field, () =>
          assert.deepEqual(other[field], near[field]),
        );
      collect(other.file + " triangles", () =>
        assert.ok(
          other.triangles < near.triangles * limit,
          other.triangles + " / " + near.triangles + " must be below " + limit,
        ),
      );
    }
  }
  return { failures, models: failures.length ? null : models };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const { failures, models } = inspectBatch(
    process.env.MODEL_STAGE || "public",
  );
  // Never emit a partial manifest. The factory promotes only a successful batch.
  if (failures.length) {
    console.error(failures.join("\n"));
    process.exitCode = 1;
  } else console.log(JSON.stringify(models, null, 2));
}

export function verifyReel(g, [first,last,fps], file) {
  for (const animation of g.animations) {
    const keys = animation.samplers.map(s=>g.accessors[s.input]);
    const begin = Math.min(...keys.map(k=>k.min[0]));
    const end = Math.max(...keys.map(k=>k.max[0]));
    assert.ok(Math.abs(begin*fps-first)<0.001 && Math.abs(end*fps-last)<0.001,
      file+" "+animation.name+" 時間軸 "+begin+".."+end+" 預期 "+first+".."+last+" @ "+fps);
  }
}
