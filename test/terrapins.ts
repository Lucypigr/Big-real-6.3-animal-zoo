import { readFileSync } from "node:fs";
import { biteStance } from "../src/feeding.ts";
import { traySlot } from "../src/provisions.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, tick, edit, catalog, type World } from "../src/world.ts";
import { terrapins, shoals } from "../src/terrapins.ts";
import { plate } from "../src/fieldGuide.ts";
import { decode } from "../src/archive.ts";
import { extinct } from "../src/institute.ts";
import { begin, cancel, incubation } from "../src/family.ts";
import { growth } from "../src/growth.ts";
import { care } from "../src/care.ts";
import { assess } from "../src/welfare.ts";
const reload = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
for (const species of terrapins) {
  test(species + "：斷水、補池、上岸取食、划水途中存讀", () => {
    const w = demo(species),
      a = w.animals[0];
    assert.equal(w.animals.length, 2);
    assert.ok(!extinct(species));
    assert.equal(plate(species).latin, catalog[species].latin);
    assert.ok(care(w, a).summary.includes(shoals[species].care[0]));
    const water = w.land.flatMap((c, p) => (c.type === "池塘" ? [p] : []));
    for (const p of water) assert.equal(edit(w, p, "拆除"), "");
    assert.ok(assess(w, a).issues.some((x) => x.includes("缺水")));
    assert.ok(begin(w, 2, 1));
    for (const p of water) assert.equal(edit(w, p, "池塘"), "");
    assert.ok(!assess(w, a).issues.some((x) => x.includes("缺水")));
    const wet = (p: number) => w.land[p]?.type === "池塘";
    for (let n = 0; n < 500 && !(wet(a.p) && wet(a.path[0]) && a.t > 0.3); n++)
      tick(w);
    assert.ok(wet(a.p) && wet(a.path[0]) && a.t > 0.3);
    for (const kind of ["飲水", "進食"])
      assert.ok(a.journal?.some((e) => e.kind === kind));
    const saved = reload(w);
    for (let i = 0; i < 700 && wet(a.p); i++) {
      tick(w);
      tick(saved);
    }
    assert.ok(!wet(a.p));
    assert.equal(a.health, 100);
    assert.deepEqual(saved, w);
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
    for (let i = 0; i < shoals[species].nursery.minutes * 600; i++) {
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
test("短頸澤龜在食臺內轉向，20個魚位都能保留前後掌支撐", () => {
  for (const species of terrapins)
    for (const size of [1, shoals[species].nursery.size])
      for (const yaw of [0, Math.PI / 2, -Math.PI / 2, Math.PI])
        for (let n = 0; n < 20; n++) {
          const length = catalog[species].length,
            reach = 0.494 * length * size;
          const stance = biteStance(
            n,
            yaw,
            reach,
            size,
            0,
            false,
            17,
            false,
            length,
          );
          const theta = yaw + stance.bodyTurn!;
          const x = stance.dx + reach * Math.cos(yaw),
            z = stance.dz - reach * Math.sin(yaw);
          const pos = traySlot(n);
          assert.ok(
            Math.hypot(
              x - 0.49 * size * length * Math.cos(theta) - pos.x,
              z + 0.49 * size * length * Math.sin(theta) - pos.z,
            ) < 1e-6,
          );
          for (const a of [-0.213, 0.213])
            for (const b of [-0.258, 0.258]) {
              const dx =
                length * size * (a * Math.cos(theta) - b * Math.sin(theta));
              const dz =
                length * size * (a * Math.sin(theta) + b * Math.cos(theta));
              assert.ok(
                Math.abs(x + dx) < 0.72 && Math.abs(z - dz) < 0.48,
                species + " " + n,
              );
            }
        }
});

test("澤龜三階模型體長符合登錄，各物種相對體高及足展不重複", () => {
  for (const suffix of ["", "-mid", "-far"]) {
    const shapes = new Map<string, number[]>();
    for (const name of terrapins) {
      const { asset, length } = catalog[name];
      const file = "public/" + asset + suffix + ".glb";
      const data = readFileSync(file);
      const g = JSON.parse(data.toString("utf8", 20, 20 + data.readUInt32LE(12)));
      const pos = g.accessors[g.meshes[0].primitives[0].attributes.POSITION];
      const [body, height, width] = pos.max.map((n: number, i: number) => (n - pos.min[i]) / length);
      assert.ok(Math.abs(body - 1) < .01, file);
      for (const [other, [h, w]] of shapes)
        assert.ok(Math.hypot(height - h, width - w) > .003, file + " 和 " + other);
      shapes.set(name, [height, width]);
    }
  }
});
