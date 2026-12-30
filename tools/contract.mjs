import { recipe } from "../src/trayMenu.ts";
import { rigContracts } from "../src/fauna.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
export function checkPlan(rows) {
  const remaining = new Map(rigContracts);
  for (const [species, asset, producer] of rows) {
    const master = remaining.get(asset);
    assert.ok(master, "未登錄或重複的製作項目 " + asset);
    assert.equal(species, master.species, asset + " 物種鍵");
    // The original sail rig is produced by the river script.
    assert.equal(
      producer,
      master.family === "sail" ? (asset === "sail" ? "river" : "permian") : master.family,
      asset + " 製作家族",
    );
    const meal = recipe(master);
    assert.ok(
      meal.name && Number.isSafeInteger(meal.price) && meal.price > 0,
      asset + " 加強餐",
    );
    remaining.delete(asset);
  }
  assert.equal(
    remaining.size,
    0,
    "缺少製作項目 " + [...remaining.keys()].join(", "),
  );
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  checkPlan(JSON.parse(fs.readFileSync(0, "utf8")));
