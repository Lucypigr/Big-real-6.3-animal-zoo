// Reuse a browser profile across two cold scene starts. Playwright routing
// disables HTTP caching, so collect requests at an actual local HTTP server.
import { createServer } from "node:http";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const root = "/Big-real-6.3-animal-zoo/";
const files = new Set(readdirSync("dist", { recursive: true }));
const file = "river-far.glb";
const expected =
  file +
  "?v=" +
  createHash("sha256")
    .update(readFileSync("dist/" + file))
    .digest("hex")
    .slice(0, 16);
const hits = [];
const server = createServer((req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;
  const name = path.slice(root.length) || "index.html";
  if (
    !path.startsWith(root) ||
    !files.has(name) ||
    name.includes("..") ||
    !name.includes(".")
  ) {
    res.writeHead(404);
    res.end();
    return;
  }
  const type = {
    html: "text/html; charset=utf-8",
    js: "text/javascript",
    css: "text/css",
    jpg: "image/jpeg",
    glb: "model/gltf-binary",
  }[name.split(".").at(-1)];
  const model = name.endsWith(".glb");
  if (model) hits.push(req.url.slice(root.length));
  res.writeHead(200, {
    "Content-Type": type ?? "application/octet-stream",
    "Cache-Control": model ? "public, max-age=600" : "no-store",
  });
  res.end(
    model && !req.url.includes("?") ? "legacy" : readFileSync("dist/" + name),
  );
});
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = "http://127.0.0.1:" + server.address().port + root;
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [],
    starts = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(base + "valley.jpg");
  // Seed the old unversioned cache entry without affecting the actual GLB.
  await p.evaluate(async (url) => {
    await (await fetch(url)).arrayBuffer();
  }, base + file);
  assert.deepEqual(hits, [file]);
  for (let i = 0; i < 2; i++) {
    const count = hits.length;
    await p.goto(base + "?lab&gl2&pass=" + i);
    await p.waitForFunction(
      () =>
        window.lab?.frames.length > 2 && !document.querySelector("#arrival"),
      null,
      { timeout: 120000 },
    );
    await p.tap("#pause");
    const state = await p.evaluate(() => ({
      actors: lab.v.scene.transformNodes.filter(
        (n) =>
          n.name === "actor" &&
          n.getChildMeshes().some((m) => m.skeleton?.bones.length === 18),
      ).length,
      models: lab.v.residentModels(),
      url: performance
        .getEntriesByType("resource")
        .find((e) => e.name.includes(".glb"))
        ?.name.split("/")
        .at(-1),
    }));
    assert.equal(state.url, expected);
    assert.deepEqual(state.models, ["river-far"]);
    assert.equal(state.actors, 2);
    starts.push({ ...state, requests: hits.length - count });
    await p.evaluate(() => localStorage.clear());
    await p.goto("about:blank");
  }
  assert.deepEqual(hits, [file, expected]);
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify(
      { root, viewport: [390, 844], cacheSeconds: 600, starts },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
  server.close();
}
