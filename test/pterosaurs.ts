import { readFileSync } from "node:fs";
import { flightRadius, trackingRadius, membraneFit } from "../src/portrait.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, tick, edit, catalog, type World } from "../src/world.ts";
import { pterosaurs, cliff, pterosaurModels } from "../src/pterosaurs.ts";
import { plate } from "../src/fieldGuide.ts";
import { decode } from "../src/archive.ts";
import { extinct, nextTask } from "../src/institute.ts";
import { begin, cancel, incubation } from "../src/family.ts";
import { growth } from "../src/growth.ts";
import { care } from "../src/care.ts";
import { flightFrame, flightProgress, practiceStroke, flightArc } from "../src/flight.ts";
const reload = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
for (const species of pterosaurs) {
  test(species + "：化石入口、短飛航道預約、落地、岸邊飲水及取食", () => {
    const w = demo(species),
      a = w.animals[0];
    assert.equal(w.animals.length, 2);
    assert.ok(extinct(species));
    assert.equal(nextTask(w, species), "發掘");
    assert.equal(plate(species).latin, catalog[species].latin);
    assert.match(care(w, a).summary, /史前食性/);
    const cash = w.cash;
    assert.ok(
      edit(
        w,
        w.land.findIndex((c) => c.type === "池塘"),
        species,
      ),
    );
    assert.equal(w.cash, cash);
    for (let n = 0; n < 220 && !a.passage; n++) tick(w);
    assert.ok(a.passage);
    assert.ok(a.journal?.some((e) => e.kind === "飲水"));
    const p = a.path[0];
    assert.ok(edit(w, p, "圍欄"));
    const saved = reload(w),
      phases = new Set();
    while (a.passage && w.time < 400) {
      phases.add(flightFrame(flightProgress(a, a.t)).label);
      tick(w);
      tick(saved);
    }
    assert.deepEqual(w, saved);
    assert.deepEqual([...phases], ["起飛", "振翅", "滑翔", "降落"]);
    assert.equal(a.passage, undefined);
    for (let n = 0; n < 800 && a.action !== "進食"; n++) tick(w);
    assert.equal(a.action, "進食");
    assert.ok(a.hunger < 15);
    assert.equal(a.health, 100);
  });
  test(species + "：配對可取消，孵化重載和幼體自主攝食成長", () => {
    let w = demo(species);
    assert.equal(begin(w, 1, 2), "");
    assert.ok(cancel(w, 1));
    assert.equal(begin(w, 2, 1), "");
    for (let i = 0; i < 2000 && !w.animals[0].brood?.laid; i++) tick(w);
    assert.ok(w.animals[0].brood?.laid);
    w = reload(w);
    for (let i = 0; i < incubation[species] * 10; i++) tick(w);
    const child = w.animals[2];
    assert.equal(child.parents?.dam, 1);
    assert.equal(child.parents?.sire, 2);
    assert.equal(growth(child, w.time).stage, "幼年");
    let meals = 0,
      drinks = 0;
    for (let i = 0; i < cliff[species].nursery.minutes * 600; i++) {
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
}
test("幼體補拍只影響多格滑翔中段，邊界平滑且不碰觸起降與成年姿勢", () => {
  for (const length of [1,2,3,4]) {
    let last = 0;
    for (let n=0; n<=1000;n++) {
      const phase = n/1000;
      assert.equal(practiceStroke(phase,length,0),undefined);
      const stroke=practiceStroke(phase,length,1);
      const strength=stroke?.strength??0;
      assert.ok(Math.abs(strength-last)<.026);
      last=strength;
      if (length===1 || phase<=.52 || phase>=.68) {
        assert.equal(stroke,undefined);
        continue;
      }
      assert.ok(stroke && stroke.frame>76 && stroke.frame<89);
      assert.equal(flightFrame(phase).label,"滑翔");
      assert.equal(practiceStroke(phase,length,.5)!.strength,strength/2);
    }
  }
});
for(const species of ["黑鳶","白腹海鵰","哈斯特鷹",...pterosaurs] as const)
  test(species+" 幼體補拍跨格與重載後的相位一致",()=>{
    const w=demo(species,true), a=w.animals[0];
    let count=0;
    for(let i=0;i<140;i++){
      tick(w);
      if(!a.passage) continue;
      const {length,crossed}=a.passage;
      const arc=flightArc(a.t,length,crossed);
      const beat=practiceStroke(arc.phase,length,growth(a,w.time).young);
      if(!beat) continue;
      assert.equal(arc.lift,1);
      const other=reload(w).animals[0];
      assert.deepEqual(practiceStroke(flightProgress(other,other.t),other.passage!.length,growth(other,w.time).young),beat);
      count++;
    }
    assert.ok(count>=7);
  });
test("主拍末端連續取樣過渡至滑翔，保留著地時間", () => {
  assert.ok(Math.abs(flightFrame(.52-1e-7).frame-flightFrame(.52).frame)<.00001);
  assert.equal(flightFrame(.52).frame,91);
  assert.equal(flightFrame(.84).frame,106+40*(.84-.68)/.32);
  assert.ok(Math.abs(flightFrame(.84).frame-126)<1e-12);
  assert.equal(flightFrame(1).frame,146);
});

test("翼膜追蹤保留直向與俯視距離，橫向漸近且保留翼展與手動下限", () => {
  for (const species of pterosaurs) {
    for (const size of [growth(demo(species,true).animals[0],0).scale,1]) {
      const span=catalog[species].span*size;
      const limit=1.15*Math.sqrt(size);
      for(const beta of [.08,.6,.82,1.05,1.21,1.49]){
        for(const azimuth of [0,.65,1.04,Math.PI/2]){
          let prior=0;
          for(let i=42;i<=230;i++){
            const aspect=i/100, fov=.8;
            const base=trackingRadius(species,size,aspect,fov,beta);
            const wing=flightRadius(span,aspect,fov,azimuth,beta);
            const fit=membraneFit(base,wing,span,aspect,fov,beta,limit);
            const distance=Math.max(fit.body,fit.spread);
            if(aspect<=1||beta<=.6) assert.deepEqual(fit,{body:base,spread:wing});
            if(aspect>=1.7 && beta>=1.21) assert.ok(distance<Math.max(base,wing));
            assert.ok(distance>=limit-1e-8);
            assert.ok(distance*aspect*Math.sin(fov/2)>=span*.5*Math.abs(Math.cos(azimuth)));
            if(prior)assert.ok(Math.abs(prior-distance)<prior*.04);
            prior=distance;
          }
        }
      }
    }
  }
});

test("長尾翼龍三階實際翼展、體長與去除縮放後的吻尾及翼膜比例", () => {
  const shapes = new Map<string, number[]>();
  for (const species of pterosaurs) {
    const { asset, length, span } = pterosaurModels[species];
    for (const lod of ["", "-mid", "-far"]) {
      const file = "public/" + asset + lod + ".glb";
      const bytes = readFileSync(file);
      const gltf = JSON.parse(bytes.toString("utf8", 20, 20 + bytes.readUInt32LE(12)));
      const { min, max } = gltf.accessors[gltf.meshes[0].primitives[0].attributes.POSITION];
      const width = max[2] - min[2];
      assert.ok(Math.abs(width / span - 1) < .01, file + " 翼展");
      assert.ok(Math.abs((max[0] - min[0]) / length - 1) < .02, file + " 體長");
      const web = gltf.nodes.find((n: { name: string }) => n.name === "web_3_L");
      const shape = [-min[0], max[0], Math.hypot(...web.translation)].map(v => v / width);
      for (const [name, reference] of shapes) {
        const same = reference.every((v, i) => Math.abs(v - shape[i]) < .002);
        assert.equal(same, name === species, file + " 與 " + name + " 的比例");
      }
      if (!lod) shapes.set(species, shape);
    }
  }
});
