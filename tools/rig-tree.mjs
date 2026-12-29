import assert from "node:assert/strict";

// Compare attachment points by name. Array order alone cannot catch a
// reparented fin, and different species may have different insertion points.
export function jointTree({ nodes, skins }, file) {
  const ids = skins[0].joints;
  const names = new Map();
  for (const i of ids) {
    const name = nodes[i]?.name;
    assert.ok(typeof name === "string" && name.length, file + " unnamed joint");
    names.set(i, name);
  }
  assert.equal(
    new Set(names.values()).size,
    ids.length,
    file + " duplicate joint",
  );
  const parent = new Map();
  for (const i of ids) {
    for (const child of nodes[i].children ?? []) {
      if (!names.has(child)) continue;
      assert.ok(
        !parent.has(child),
        file + " multiple parents of " + names.get(child),
      );
      parent.set(child, i);
    }
  }
  assert.equal(ids.length - parent.size, 1, file + " expected one root");
  for (const i of ids) {
    const seen = new Set();
    for (let j = i; parent.has(j); j = parent.get(j)) {
      assert.ok(!seen.has(j), file + " cycle at " + names.get(j));
      seen.add(j);
    }
  }
  return Object.fromEntries(
    ids.map((i) => [names.get(i), names.get(parent.get(i)) ?? null]),
  );
}
