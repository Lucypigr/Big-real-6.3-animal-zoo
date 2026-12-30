import { evidence, version } from "./evidence.mjs";
import { demo, gate, deliveryPath, tick } from "../src/world.ts";
import { rigContracts } from "../src/fauna.ts";
import { trayMenus, feedFor } from "../src/trayMenu.ts";
import { borrow } from "../src/finance.ts";
import { decode } from "../src/archive.ts";
import { installation, toggleDepot } from "../src/depot.ts";
import { packPrice, requestPack } from "../src/pantry.ts";
import { sendCourier, courierFee } from "../src/courier.ts";
import fs from "node:fs";
import assert from "node:assert/strict";
const rows = [];
for (const { species, family } of rigContracts.values()) {
  const w = demo(species),
    f = feedFor(species);
  const loan = w.cash < installation + packPrice(f) + courierFee;
  if (loan) assert.equal(borrow(w, 600), "");
  assert.equal(toggleDepot(w), "");
  assert.equal(requestPack(w, f), "");
  while (w.time < 30) tick(w);
  const stations = [...trayMenus(w).keys()].filter((p) =>
    deliveryPath(w, gate, p),
  );
  stations.sort(
    (a, b) => deliveryPath(w, gate, a).length - deliveryPath(w, gate, b).length,
  );
  const p = stations[0];
  const error = sendCourier(w, p, f);
  let unloaded;
  while (!error && w.time < 2400 && !w.depot.pantry[f].issued) {
    tick(w);
    if (w.depot.courier?.qty === 0) unloaded ??= w.time;
  }
  const meal = w.animals.find((a) =>
    a.journal?.some((e) => e.kind === "食臺加強餐" && e.value === p),
  );
  if (meal) {
    assert.ok(unloaded && unloaded <= w.time);
    assert.equal(w.finance.totals.transport,courierFee);
    assert.equal(meal.mealPlan, 300);
    assert.equal(w.depot.pantry[f].sites[p] + w.depot.pantry[f].issued, 4);
    assert.equal(w.finance.totals.care, packPrice(f));
    assert.deepEqual(
      decode(JSON.stringify({ world: w, date: "2026-12-30" })).world.depot,
      w.depot,
    );
  } else console.log(species, p, error || w.depot.courier, unloaded, stations);
  rows.push({
    species,
    family,
    loan,
    p,
    unloaded,
    meal: meal ? w.time : null,
    error,
  });
}
const passed = rows.filter((r) => r.meal).length;
fs.writeFileSync(
  evidence("courier"),
  JSON.stringify({ version, passed, rows }, null, 2) + "\n",
);
console.log("served", passed, rows.length);
assert.equal(passed, rows.length);
