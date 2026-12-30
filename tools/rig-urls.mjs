// Only compact relative URLs enter the runtime. Production inputs, source
// signatures and the full factory manifest stay outside the Pages tree.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

export function rigUrls(index, read) {
  const urls = {};
  for (const [asset, { outputs }] of Object.entries(index)) {
    assert.match(asset, /^[a-z0-9-]+$/);
    assert.equal(Object.keys(outputs).length, 3, asset);
    for (const suffix of ["", "-mid", "-far"]) {
      const key = asset + suffix;
      const file = key + ".glb";
      const hash = outputs[file];
      assert.ok(!Object.hasOwn(urls, key), file);
      assert.match(hash, /^[0-9a-f]{64}$/, file);
      if (read) {
        const actual = createHash("sha256").update(read(file)).digest("hex");
        assert.equal(actual, hash, file + " 與量產清單不符");
      }
      urls[key] = "./" + file + "?v=" + hash.slice(0, 16);
    }
  }
  assert.ok(Object.keys(urls).length);
  return urls;
}
export function readRigUrls(check = false) {
  return rigUrls(
    JSON.parse(readFileSync("docs/build-inputs.json", "utf8")),
    check ? (file) => readFileSync("public/" + file) : undefined,
  );
}
