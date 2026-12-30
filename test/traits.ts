import { test } from "node:test";
import assert from "node:assert/strict";
import {
  edit,
  demo,
  tick,
  catalog,
  type World,
  type Species,
} from "../src/world.ts";
import { decode } from "../src/archive.ts";
import { sex, begin, hatch, incubation } from "../src/family.ts";
import { recruit, vetTick } from "../src/vet.ts";
import { growth, nursery } from "../src/growth.ts";
import {
  midpoint,
  offspring,
  broodTime,
  climateLoad,
  appetite,
  illnessCost,
  type Traits,
} from "../src/traits.ts";
const reload = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function born() {
  const w = demo("異齒龍");
  assert.equal(begin(w, 1, 2), "");
  while (w.time < 2000 && w.animals.length === 2) tick(w);
  assert.equal(w.animals.length, 3);
  return w;
}
test("所有候選的雙親中值、傳代變異與讀取不擾動模擬", () => {
  for (const sp of Object.keys(catalog) as Species[]) {
    const w = demo(sp),
      [a, b] = w.animals;
    assert.ok(a && b, sp);
    const seed = w.seed,
      mid = midpoint(a, b);
    const samples = new Set<string>();
    for (const t of [1, 100, 200, 800]) {
      const child = offspring(a, b, t);
      assert.deepEqual(child, offspring(a, b, t));
      for (const key of Object.keys(mid) as (keyof Traits)[])
        assert.ok(Math.abs(child[key] - mid[key]) <= 6);
      samples.add(JSON.stringify(child));
    }
    assert.ok(samples.size > 1);
    assert.equal(seed, w.seed);
    assert.equal(broodTime(incubation[sp], a, b), incubation[sp]);
  }
});
test("新生性狀逐值驗證，舊譜系載入保留中性需求", () => {
  const w = born(),
    data = w.animals[2].parents!;
  assert.deepEqual(data.traits, offspring(w.animals[0], w.animals[1], w.time));
  assert.deepEqual(reload(w), w);
  for (const key of Object.keys(data.traits!) as (keyof Traits)[]) {
    const copy = structuredClone(w);
    copy.animals[2].parents!.traits![key]++;
    assert.throws(() => reload(copy));
  }
  delete data.traits;
  const legacy = reload(w).animals[2];
  assert.deepEqual(
    [appetite(legacy), climateLoad(legacy), illnessCost(legacy)],
    [1, 1, 1],
  );
});
test("成年食量、寒流飢餓與醫療健康扣減使用子代性狀", () => {
  const w = born(),
    child = w.animals[2];
  w.time += nursery[child.species].minutes * 600;
  w.climate = { region: 5, seed: 9, version: 1 };
  child.hunger = 20;
  tick(w);
  assert.ok(
    Math.abs(
      child.hunger - 20 - (0.09 + 0.02 * climateLoad(child)) * appetite(child),
    ) < 1e-8,
  );
  assert.equal(recruit(w), "");
  w.vet!.duty = false;
  w.time = Math.ceil(w.time / 100) * 100;
  w.vet!.cases[child.id] = { source: 0, since: w.time - 100, isolated: true };
  child.health = 90;
  vetTick(w, new Map());
  assert.equal(child.health, 90 - illnessCost(child));
});
test("子代成年後的繁育期控制實際孵化邊界", () => {
  for (const fertility of [10, 90]) {
    const w = demo("異齒龍"),
      [a, b] = w.animals;
    assert.equal(begin(w, 1, 2), "");
    while (w.time < 2000 && !a.brood!.laid) tick(w);
    // Controlled phenotype fixture to isolate the hatch threshold.
    a.parents = {
      dam: 100,
      sire: 101,
      vigor: 50,
      traits: { mass: 50, adaptation: 50, resilience: 50, fertility },
    };
    const seconds = broodTime(incubation[a.species], a, b);
    assert.ok(
      fertility < 50
        ? seconds > incubation[a.species]
        : seconds < incubation[a.species],
    );
    a.brood!.elapsed = seconds - 2;
    w.time = a.brood!.laid! + 10 * (seconds - 1);
    hatch(w);
    assert.equal(w.animals.length, 2);
    w.time += 10;
    hatch(w);
    assert.equal(w.animals.length, 3);
  }
});
test("三代赤狐實際配對，非血親引進、妊娠讀檔、再傳代與空間上限", () => {
  let w = demo("赤狐");
  assert.equal(begin(w, 1, 2), "");
  while (
    w.time < 12000 &&
    (!w.animals[2] || growth(w.animals[2], w.time).remaining)
  )
    tick(w);
  const a = w.animals[2];
  assert.equal(growth(a, w.time).stage, "成年");
  assert.match(begin(w, a.id, sex(a) === "雌" ? 2 : 1), /血親/);
  const preferred = sex(a) === "雄" ? "雌" : "雄";
  assert.ok(
    [79, 80, 81, 82, 83, 84, 85].some(
      (p) => !edit(w, p, a.species, false, preferred),
    ),
  );
  const b = w.animals[3];
  assert.equal(begin(w, a.id, b.id), "");
  const [dam, sire] = sex(a) === "雌" ? [a, b] : [b, a];
  const period = broodTime(incubation[a.species], dam, sire);
  assert.notEqual(period, incubation[a.species]);
  while (w.time < 13000 && !dam.brood?.laid) tick(w);
  const start = dam.brood!.laid!;
  w = reload(w);
  while (w.time < 15000 && w.animals.length < 5) tick(w);
  const baby = w.animals[4];
  assert.equal(baby.rearedSince, start + period * 10);
  assert.deepEqual(baby.parents?.traits, offspring(dam, sire, w.time));
  assert.ok(w.animals.every((x) => x.health === 100));
  assert.match(begin(w, a.id, b.id), /擴充/);
  assert.deepEqual(reload(w), w);
});

import { visibleGrowth } from "../src/growth.ts";
import { stature, statureRange } from "../src/traits.ts";
test("各物種的實際傳代落在選育預測內，年齡曲線與空間需求不變", () => {
  for (const species of Object.keys(catalog) as Species[]) {
    const [a, b] = demo(species).animals;
    const [lo, hi] = statureRange(a, b);
    assert.deepEqual(visibleGrowth(a, 0), growth(a, 0));
    for (const born of [0, 1, 10, 100, 1000]) {
      const traits = offspring(a, b, born);
      const child = {
        ...a,
        rearedSince: born,
        parents: { dam: a.id, sire: b.id, vigor: 50, traits },
      };
      const size = stature(traits.mass);
      assert.ok(lo <= size && size <= hi);
      for (const fraction of [0, 0.52, 1, 5]) {
        const t = born + fraction * nursery[species].minutes * 600;
        const normal = growth({ ...a, rearedSince: born }, t);
        assert.deepEqual(growth(child, t), normal);
        assert.deepEqual(visibleGrowth(child, t), {
          ...normal,
          scale: normal.scale * size,
        });
      }
    }
  }
});
test("體長上下限、舊譜系中性與出生存讀", () => {
  const w = born(),
    child = w.animals[2];
  assert.deepEqual(
    visibleGrowth(reload(w).animals[2], w.time),
    visibleGrowth(child, w.time),
  );
  for (const score of [0, 100]) {
    child.parents!.traits!.mass = score;
    assert.deepEqual(
      statureRange(child, child),
      score === 0
        ? [Math.cbrt(0.8), stature(6)]
        : [stature(94), Math.cbrt(1.2)],
    );
  }
  delete child.parents!.traits;
  assert.deepEqual(visibleGrowth(child, w.time), growth(child, w.time));
});
