// Inspect the exact local Pages tree. Do not publish, and do not include
// mutable source/build directories in the deployable payload.
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
import { version } from "./evidence.mjs";
const index = JSON.parse(readFileSync("docs/build-inputs.json"));
const models = new Map(
  Object.values(index).flatMap((group) => Object.entries(group.outputs)),
);
assert.equal(models.size, 3 * Object.keys(index).length);
const bundle = readFileSync("dist/era.js","utf8");
const files = readdirSync("dist", { recursive: true }).sort();
const tree = createHash("sha256");
const runtime = {};
let largest = "",
  maxBytes = 0,
  bytes = 0,
  count = 0;
for (const name of files) {
  const file = "dist/" + name;
  const stat = lstatSync(file);
  if (stat.isDirectory()) continue;
  assert.ok(stat.isFile(), name);
  assert.ok(!/(^|\/)\.|\.(?:ts|py|blend|map|env\.local)$/.test(name), name);
  const data = readFileSync(file);
  const digest = createHash("sha256").update(data).digest("hex");
  if (name.endsWith(".glb")) {
    assert.equal(digest, models.get(name), name);
    const url = "./" + name + "?v=" + digest.slice(0,16);
    assert.ok(bundle.includes(JSON.stringify(url)), "模型版本未接入 " + name);
    models.delete(name);
  }
  if (name.endsWith(".js") || name.endsWith(".css") || name === "index.html")
    runtime[name] = digest;
  if (data.length > maxBytes) {
    largest = name;
    maxBytes = data.length;
  }
  tree.update(JSON.stringify([name, digest]) + "\n");
  count++;
  bytes += data.length;
}
assert.deepEqual([...models.keys()], []);
for (const name of ["index.html", "era.js", "forecast.worker.js"])
  assert.ok(runtime[name]);
assert.ok(maxBytes < 100 * 1024 * 1024 && bytes < 1024 ** 3);
console.log(
  JSON.stringify(
    {
      version,
      localOnly: true,
      bytes,
      count,
      largest,
      maxBytes,
      models: Object.keys(index).length * 3,
      runtime,
      tree: tree.digest("hex"),
    },
    null,
    2,
  ),
);
