// Join the player roster to the promoted outputs. Do not infer art approval
// from successful exports or count colour variants as species.
import { catalog, demo } from "../src/world.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createHash } from "node:crypto";
const read = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const rows = read("docs/assets.json"),
  builds = read("docs/build-inputs.json");
const open = new Map(rows.map((row) => [row.file, row]));
assert.equal(open.size, rows.length);
const result = [];
for (const [name, entry] of Object.entries(catalog)) {
  const w = demo(name);
  assert.ok(
    w.animals.some((a) => a.species === name),
    name + " trial introduction failed",
  );
  const files = ["", "-mid", "-far"].map((suffix) => {
    const file = entry.asset + suffix + ".glb";
    const row = open.get(file);
    assert.ok(row, "Missing or duplicate " + file);
    const hash = createHash("sha256")
      .update(fs.readFileSync("public/" + file))
      .digest("hex");
    assert.equal(row.sha256, hash, file);
    assert.equal(builds[entry.asset]?.outputs[file], hash, file);
    open.delete(file);
    return row;
  });
  result.push({
    name,
    asset: entry.asset,
    domain: entry.domain,
    bones: files[0].bones.length,
    triangles: files.map((f) => f.triangles),
    bytes: files.map((f) => f.size),
  });
}
assert.deepEqual([...open.keys()], []);
assert.equal(Object.keys(builds).length, result.length);
console.log(JSON.stringify(result, null, 2));
