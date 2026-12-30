import assert from "node:assert/strict";
import { test } from "node:test";
import { admission } from "../src/admission.ts";
import {
  fresh,
  edit,
  demo,
  catalog,
  tick,
  type Species,
} from "../src/world.ts";
import { decode } from "../src/archive.ts";
import { setLimit } from "../src/population.ts";
import { openLedger } from "../src/finance.ts";
import { begin } from "../src/family.ts";

test("單隻可負擔，雙隻超支、上限或第二格不足時不改原園", () => {
  const w = fresh();
  openLedger(w);
  const species = "赤狐";
  w.cash = catalog[species].cost;
  const original = structuredClone(w);
  assert.match(admission(w, species, 80, "一對").issue!, /資金/);
  const single = admission(w, species, 80, "雄");
  assert.equal(single.next?.cash, 0);
  assert.equal(single.added?.[0].sex, "雄");
  assert.match(single.lines!.join(" "), /缺水/);
  assert.deepEqual(w, original);
  const pool = fresh();
  for (const q of [95, 96]) assert.equal(edit(pool, q, "池塘"), "");
  assert.match(admission(pool, "錦鯉", 95, "一對").issue!, /第二個/);
  assert.equal(pool.animals.length, 0);
  assert.equal(edit(pool, 97, "池塘"), "");
  assert.equal(setLimit(pool, "錦鯉", 1), "");
  assert.match(admission(pool, "錦鯉", 95, "一對").issue!, /上限/);
  assert.equal(setLimit(pool, "錦鯉", 2), "");
  const plan = admission(pool, "錦鯉", 95, "一對");
  assert.equal(plan.added?.length, 2);
  assert.match(plan.lines!.join(" "), /上限/);
});

test("原有動物佔位、混養限制及乾地不能用試算繞過", () => {
  const w = demo("赤狐");
  const before = structuredClone(w);
  for (const [p, n] of [
    [w.animals[0].p, "赤狐"],
    [81, "普氏野馬"],
    [81, "錦鯉"],
    [97, "赤狐"],
  ] as const) {
    const reason = edit(structuredClone(w), p, n);
    assert.ok(reason);
    assert.equal(admission(w, n, p, "雌").issue, reason);
  }
  assert.deepEqual(w, before);
});

test("全物種雙親預覽與兩次正式購買、金流、繁育資格及重載一致", () => {
  for (const species of Object.keys(catalog) as Species[]) {
    const w = fresh();
    for (const p of [95, 96, 97, 110, 111, 112, 125, 126, 127])
      assert.equal(edit(w, p, "池塘"), "");
    assert.equal(edit(w, 80, "食臺"), "");
    openLedger(w);
    const original = structuredClone(w);
    const first = catalog[species].domain === "水生" ? 95 : 81;
    const plan = admission(w, species, first, "一對");
    assert.deepEqual(w, original);
    assert.ok(plan.next, species + plan.issue);
    const [dam, sire] = plan.added;
    assert.equal(dam.p, first);
    assert.notEqual(dam.p, sire.p);
    assert.equal(plan.cost, catalog[species].cost * 2);
    assert.equal(edit(w, dam.p, species, false, "雌"), "");
    assert.equal(edit(w, sire.p, species, false, "雄"), "");
    assert.deepEqual(plan.next, w, species);
    const outcome = begin(structuredClone(w), dam.id, sire.id);
    assert.ok(plan.lines.join(" ").includes(outcome || "可另行配對"), species);
    const reload = decode(
      JSON.stringify({ date: "2026-12-30", world: plan.next }),
    ).world;
    assert.deepEqual(reload, w, species);
    for (let t = 0; t < 20; t++) tick(reload);
    assert.ok(
      reload.animals.every((a) => a.action !== "適應"),
      species,
    );
  }
});

test("依移動域揭露起降、水陸、攀爬與泳道條件，含原住個體預留", () => {
  for (const [species, p, metric] of [
    ["黑鳶", 80, "同高直線草地"],
    ["巴西龜", 80, "水陸配置"],
    ["日本獼猴", 81, "攀爬空間"],
    ["錦鯉", 81, "直線水道"],
  ] as const) {
    const w = demo(species);
    const plan = admission(w, species, p, "雌");
    assert.ok(plan.next, plan.issue);
    assert.ok(
      plan.lines.some((row) => row.startsWith(metric)),
      species,
    );
    assert.equal(plan.next.animals.length, w.animals.length + 1);
  }
  const w = demo("赤狐");
  assert.equal(begin(w, 1, 2), "");
  const plan = admission(w, "赤狐", 81, "一對");
  assert.ok(plan.next);
  assert.match(plan.lines.join(" "), /含原住與預留需 25 格/);
  assert.match(plan.lines.join(" "), /含一隻子代需 30 格.*擴充 4 格/);
  assert.ok(plan.next.animals[0].brood);
  assert.ok(!plan.added[0].brood);
});

import { gate, deliveryPath } from "../src/world.ts";
import { crocodileScale } from "../src/fauna.ts";

for (const species of ["密西西比短吻鱷", "澳洲淡水鱷","古巴鱷","馬來長吻鱷"] as const) {
  test(species + " 分岸補給、入水上岸、孵化後幼體吃喝，跨期重載", () => {
    let w = demo(species);
    assert.equal(crocodileScale(species) * 4, catalog[species].length);
    const trays = w.land.flatMap((c,i) => c.type === "食臺" ? [i] : []);
    assert.equal(trays.length, 2);
    for (const p of trays) assert.ok(deliveryPath(w,gate,p));
    assert.equal(begin(w,1,2), "");
    let water=false, back=false, ate=false, drank=false;
    for(let i=0;i<5000;i++){
      tick(w);
      if(i===350 || i===850)
        w=decode(JSON.stringify({world:w,date:"2026-12-30"})).world;
      const dam=w.animals[0], child=w.animals[2];
      if(w.land[dam.p].type==="池塘") water=true;
      else if(water) back=true;
      ate ||= child?.action==="進食";
      drank ||= child?.action==="飲水";
      assert.ok(w.animals.every(a=>a.health===100),"健康下降 "+w.time);
    }
    assert.equal(w.animals[2]?.parents?.dam,1);
    assert.equal(w.animals[2]?.parents?.sire,2);
    assert.ok(water && back && ate && drank);
  });
}

import { siteSpecies } from "../src/siteSpecies.ts";
import { rigContract } from "../src/fauna.ts";
test("同址比較用相同原園分別試算，不帶入上一個物種的配額與預留", () => {
  const w = fresh();
  assert.equal(setLimit(w, "巨刺龍", 1), "");
  const before = structuredClone(w);
  const rows = siteSpecies(w, "巨刺龍", 112, "一對");
  assert.equal(rows.length, 5);
  assert.equal(rows[0].species, "巨刺龍");
  assert.match(rows[0].issue!, /上限/);
  const smaller = rows.find((r) => r.species === "巴山龍")!;
  assert.equal(smaller.cost, 1840);
  assert.match(smaller.lines!.join(" "), /含一隻子代需 21 格/);
  assert.deepEqual(w, before);
  const lowCash = { ...w, cash: 1850 };
  const other = siteSpecies(lowCash, "釘狀龍", 112, "一對");
  assert.match(other[0].issue!, /資金/);
  assert.equal(other.filter((r) => r.lines).length, 1);
  assert.equal(w.animals.length, 0);
});
test("全物種同址清單和正式引進回覆一致，體型分組不混用移動域", () => {
  const w = fresh();
  for (const q of [97, 98, 99, 112, 113, 114])
    assert.equal(edit(w, q, "池塘"), "");
  const before = structuredClone(w);
  const all = Object.keys(catalog) as Species[];
  for (const name of all) {
    const model = catalog[name],
      family = rigContract(model.asset).family;
    const site = model.domain === "水生" ? 112 : 81;
    const rows = siteSpecies(w, name, site, "雄");
    assert.equal(rows[0].species, name);
    assert.equal(
      rows.length,
      all.filter((n) => rigContract(catalog[n].asset).family === family).length,
    );
    assert.equal(new Set(rows.map((r) => r.species)).size, rows.length);
    for (const row of rows) {
      assert.equal(catalog[row.species].domain, model.domain);
      const plan = admission(w, row.species, site, "雄");
      assert.equal(row.issue, plan.issue);
      assert.equal(row.cost, plan.cost);
      assert.deepEqual(row.lines, plan.lines?.slice(1));
    }
  }
  assert.deepEqual(w, before);
});

test("長身成對引進優先留出體長，保留指定落腳及狹小園區的照護警示",()=>{
  const w=fresh();
  for(const species of ["巨刺龍","巴山龍"] as const){
    const pair=admission(w,species,112,"一對");
    const q=pair.places![1];
    assert.ok(Math.hypot(q%15-7,Math.floor(q/15)-7)*3>=catalog[species].length);
    assert.equal(admission(w,species,112,"一對",undefined,111).places![1],111);
  }
  for(const p of [96,97,110,113,126,127])assert.equal(edit(w,p,"圍欄"),"");
  const tight=admission(w,"巨刺龍",112,"一對");
  assert.deepEqual(tight.places,[112,111]);
  assert.ok(tight.gap!>0);
});
