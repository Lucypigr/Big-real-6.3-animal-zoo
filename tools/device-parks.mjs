// Package, validate and freeze the initial conditions for cross-device tests.
import { readFileSync, writeFileSync } from "node:fs";
import { fresh } from "../src/world.ts";
import { riverPark } from "../src/riverPark.ts";
import { lodgePlan } from "../src/riverLodge.ts";
import { decode } from "../src/archive.ts";
import assert from "node:assert/strict";
const river = lodgePlan(riverPark(fresh(), true).world).world;
river.open = true;
const outer = JSON.parse(readFileSync("test/fixtures/outer-ring.json"));
for (const [name, world] of Object.entries({ river, outer })) {
  const raw = JSON.stringify({ world, date: "2026-12-30" });
  assert.deepEqual(decode(raw).world, JSON.parse(raw).world);
  writeFileSync("docs/device-" + name + ".json", raw + "\n");
  console.log(name, world.time, world.guests.length, world.animals.length);
}
