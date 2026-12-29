import {familyPlan} from "./family-plan.mjs";
import { evidence, version } from "./evidence.mjs";
// Join the three independently generated park runs against live registration.
// Existing footage is evidence of inspection, never automatic art approval.
import { readFileSync, writeFileSync, statSync } from "node:fs";
import { rigContracts } from "../src/fauna.ts";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const read = (file) => readFileSync(file, "utf8");
const suffix = version.replaceAll(".", "");
const load = (name) => JSON.parse(read(evidence(name)));
const data = load("park-batch");
const roster = new Map(
  [...rigContracts].map(([asset, r]) => [r.species, { asset, ...r }]),
);
function indexed(rows) {
  const map = new Map();
  for (const row of rows) {
    const key = row.species;
    assert.ok(roster.has(key) && !map.has(key), "未知或重複物種 " + key);
    assert.equal(row.family, roster.get(key).family, key);
    map.set(key, row);
  }
  assert.equal(map.size, roster.size);
  return map;
}
const parks = indexed(data.rows),
  births = indexed(load("breeding")),
  moves = indexed(load("migration"));
const photos = new Map();
for (const line of read("docs/QUALITY_GAPS.md")
  .split("## 階段判定")[0]
  .split("\n")) {
  const [, name, photo, gap] = line.split("|");
  if (!name || name === "物種" || name === "---") continue;
  const path = photo.match(/\]\(([^)]+)\)/)?.[1];
  assert.ok(roster.has(name) && path && gap && !photos.has(name), line);
  assert.ok(statSync("docs/" + path).size > 0);
  photos.set(name, photo);
}
const files = JSON.parse(read("docs/assets.json"));
const hashes = new Map(files.map((f) => [f.file, f.sha256]));
assert.equal(hashes.size, roster.size * 3);
const table = [];
for (const [key, { asset, family }] of roster) {
  const r = parks.get(key),
    b = births.get(key),
    m = moves.get(key);
  assert.ok(photos.has(key) && !r.issues.length && !b.issue && !m.error, key);
  assert.ok(
    b.born > b.laid &&
      b.meals > 0 &&
      b.health === 100 &&
      m.health === 100 &&
      m.ticks > 0,
    key,
  );
  for (const [i, lod] of ["", "-mid", "-far"].entries()) {
    const file = asset + lod + ".glb";
    assert.equal(
      createHash("sha256")
        .update(readFileSync("public/" + file))
        .digest("hex"),
      hashes.get(file),
      file,
    );
    assert.ok(r.bones[i] > 0 && r.triangles[i] > 0);
  }
  table.push(
    [
      family,
      key,
      r.era,
      r.domain,
      r.bones[0],
      r.triangles.join(" / "),
      b.born,
      m.ticks,
      photos.get(key),
    ].join(" | "),
  );
}
const groups = Map.groupBy(parks.values(), (r) => r.family);
assert.equal(
  data.counts.shared,
  [...groups.values()].filter((g) => g.length > 1).length,
);
assert.equal(data.counts.families, groups.size);
assert.equal(data.counts.species, parks.size);
assert.equal(data.counts.glbs, hashes.size);
writeFileSync(
  "docs/COVERAGE.md",
  [
    "# 動物製作與實測對照 · " + version,
    "",
    parks.size +
      " 種可玩候選，" +
      groups.size +
      " 組母版，其中 " +
      data.counts.shared +
      " 組已跨種使用。" +
      hashes.size +
      " 個模型逐檔核對 SHA-256。各列均待正式美術與裝置驗收，既有實景可能攝於先前版本。詳見[逐種缺口](QUALITY_GAPS.md)。",
    "",
    "由 node tools/coverage.mjs 彙整[園區](park-batch-" +
      suffix +
      ".json)、[繁育](breeding-" +
      suffix +
      ".json)及[遷園](migration-" +
      suffix +
      ".json)。出生為配對園時鐘，結案為新接收園時鐘。每秒 10 tick，各測試分開執行。",
    "",
    ...familyPlan(groups),
    "母版 | 物種 | 時代 | 移動 | 近景骨數 | 近中遠三角形 | 出生 tick | 結案 tick | 實景",
    "---|---|---|---|---:|---:|---:|---:|---",
    ...table,
    "",
  ].join("\n"),
);
console.log(parks.size, groups.size, hashes.size);
