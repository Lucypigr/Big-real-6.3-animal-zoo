import { evidence } from "./evidence.mjs";
import { jointTree } from "./rig-tree.mjs";
// Join the build manifest to the same starter parks a player can load.
// Simulation evidence is deliberately separate from visual acceptance.
import { rigContracts, catalog } from "../src/fauna.ts";
import { demo, tick } from "../src/world.ts";
import { plate } from "../src/fieldGuide.ts";
import { decode } from "../src/archive.ts";
import { extinct } from "../src/institute.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createHash } from "node:crypto";
const manifest = JSON.parse(fs.readFileSync("docs/assets.json"));
const signatures = JSON.parse(fs.readFileSync("docs/build-inputs.json"));
const files = new Map(manifest.map((record) => [record.file, record]));
const rows = [];
const families = new Map();
const trees = new Map();
const base = new Map();
function tree(file, bytes) {
  return jointTree(
    JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12))),
    file,
  );
}
assert.equal(files.size, rigContracts.size * 3);
assert.equal(Object.keys(catalog).length, rigContracts.size);
for (const [asset, { family, species }] of rigContracts) {
  let skeleton;
  const rig = ["", "-mid", "-far"].map((suffix) => {
    const file = asset + suffix + ".glb";
    const info = files.get(file);
    assert.ok(info, file);
    const bytes = fs.readFileSync("public/" + file);
    const actual = tree(file, bytes);
    skeleton ??= actual;
    assert.deepEqual(actual, skeleton, file);
    const sha = createHash("sha256").update(bytes).digest("hex");
    assert.equal(sha, info.sha256, file);
    assert.equal(sha, signatures[asset].outputs[file], file);
    return info;
  });
  assert.ok(
    rig[0].triangles > rig[1].triangles && rig[1].triangles > rig[2].triangles,
    species,
  );
  const signature = JSON.stringify(Object.entries(skeleton).sort());
  if (!trees.has(signature)) trees.set(signature, []);
  trees.get(signature).push(species);
  if (!base.has(family)) base.set(family, skeleton);
  const parentChanges = Object.entries(skeleton)
    .filter(([joint, parent]) => base.get(family)[joint] !== parent)
    .map(([joint, parent]) => ({
      joint,
      from: base.get(family)[joint],
      parent,
    }));
  const { latin, source } = plate(species);
  let w = demo(species);
  // Construction and hiring can succeed only partially on a starter budget.
  // Check both layouts before a missing parent skews later breeding evidence.
  for (const [layout, park] of [
    ["一般", w],
    ["繁育", demo(species, false, true)],
  ]) {
    const label = species + layout + "園";
    const expected = catalog[species].domain === "水生" ? 3 : 2;
    assert.equal(park.animals.length, expected, label + "引進數量");
    assert.ok(park.animals.every((a) => a.species === species), label);
    assert.ok(park.keeper && park.cash >= 0, label + "飼育員與預算");
  }
  const subjects = w.animals.map((a) => ({
    id: a.id,
    ate: 0,
    drank: 0,
    arrivals: 0,
    lowest: 100,
    previous: a.p,
  }));
  const actions = new Set();
  for (let i = 1; i <= 1800; i++) {
    tick(w);
    if (i === 900) {
      const loaded = decode(
        JSON.stringify({ date: "2026-12-30", world: w }),
      ).world;
      assert.deepEqual(loaded, w);
      w = loaded;
    }
    for (const [j, a] of w.animals.entries()) {
      const entry = subjects[j];
      assert.equal(entry.id, a.id);
      actions.add(a.action);
      if (entry.previous !== a.p) {
        entry.arrivals++;
        entry.previous = a.p;
      }
      entry.lowest = Math.min(entry.lowest, a.health);
      for (const e of a.journal ?? [])
        if (e.at === i) {
          if (e.kind === "進食") entry.ate++;
          if (e.kind === "飲水") entry.drank++;
        }
    }
  }
  families.set(family, (families.get(family) ?? 0) + 1);
  const domain = catalog[species].domain;
  const issues = [];
  for (const a of subjects) {
    if (!a.arrivals) issues.push(a.id + " 未換格");
    if (!a.ate) issues.push(a.id + " 未進食");
    if (domain !== "水生" && !a.drank) issues.push(a.id + " 未飲水");
    if (a.lowest < 90) issues.push(a.id + " 健康低於 90");
  }
  if (!w.views) issues.push("未觀賞");
  rows.push({
    family,
    species,
    latin,
    source,
    domain,
    era: extinct(species) ? "史前" : "現代",
    triangles: rig.map((r) => r.triangles),
    bones: rig.map((r) => r.bones.length),
    parentChanges,
    subjects,
    views: w.views,
    cash: w.cash,
    actions: [...actions],
    issues,
  });
}
const counts = {
  species: rows.length,
  extinct: rows.filter((r) => r.era === "史前").length,
  glbs: files.size,
  namedTrees: trees.size,
  families: families.size,
  shared: [...families.values()].filter((n) => n > 1).length,
};
const issues = rows
  .filter((r) => r.issues.length)
  .map(({ species, issues }) => [species, issues]);
console.log(counts, issues);
fs.writeFileSync(
  process.env.OUT || evidence("park-batch"),
  JSON.stringify(
    { counts, sameNamedTree: [...trees.values()], rows },
    null,
    2,
  ) + "\n",
);
assert.deepEqual(
  issues,
  [],
  "Inspect per-animal exceptions in the batch report",
);
