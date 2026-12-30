import assert from "node:assert/strict";
import { resolve } from "node:path";
const root = resolve(process.argv[2] || ".") + "/src/";
const { marketPark } = await import(root + "expansion.ts");
const { tick, edit, accessRules } = await import(root + "world.ts");
const { tileAt } = await import(root + "board.ts");
const { decode } = await import(root + "archive.ts");
for (const trees of [false, true])
  for (const seed of [497, 1241, 3051, 8069]) {
    let w = marketPark();
    w.seed = seed;
    w.climate = { version: 1, region: 4, seed: 3 };
    if (trees)
      for (const [i, j] of [
        [31, 9],
        [31, 13],
        [35, 13],
        [34, 8],
        [20, 8],
        [21, 10],
      ])
        assert.equal(edit(w, tileAt(i, j), "林木"), "");
    const low = w.animals.map(() => 100),
      orders = w.animals.map(() => []);
    for (let i = 1; i <= 1800; i++) {
      tick(w);
      w.animals.forEach((a, k) => {
        low[k] = Math.min(low[k], a.health);
        const ev = a.journal?.at(-1);
        if (ev?.at !== i || !["進食", "飲水"].includes(ev.kind)) return;
        if (ev.kind === "飲水") assert.ok(accessRules(w, a).drink(a.p));
        else assert.equal(w.land[a.p].type, "食臺");
        if (orders[k].length < 2) orders[k].push([ev.kind, i, a.p]);
      });
      if ([50, 100, 300, 950].includes(i)) {
        const restored = decode(
          JSON.stringify({ world: w, date: "2026-12-31" }),
        ).world;
        assert.deepEqual(restored, w);
        w = restored;
      }
    }
    assert.ok(w.sales > 0);
    console.log(
      JSON.stringify({
        trees,
        seed,
        low: low.map((n) => +n.toFixed(1)),
        orders,
        sales: w.sales,
      }),
    );
  }
