import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 600, height: 600 },
    hasTouch: true,
  });
  const requests = [],
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    const file = new URL(r.url()).pathname.split("/").at(-1);
    if (file.endsWith(".glb")) requests.push(file);
  });
  if (process.env.WRONG_CLIP === "1") {
    // Keep geometry and joint weights intact so the file still imports.
    const body = fs.readFileSync("public/river-mid.glb");
    const offset = body.indexOf('"SpineAction"');
    assert.ok(offset >= 20 && offset < 20 + body.readUInt32LE(12));
    body.write('"OtherAction"', offset);
    await page.route("**/river-mid.glb*", (r) =>
      r.fulfill({ contentType: "model/gltf-binary", body }),
    );
  } else {
    await page.route("**/river-mid.glb*", (r) =>
      r.fulfill({ status: 404, body: "Missing" }),
    );
  }
  page.setDefaultTimeout(90000);
  await page.goto((process.env.URL || "http://localhost:4173") + "/?lab&gl2");
  await page.waitForFunction(() => window.lab?.frames.length >= 4);
  const tap = async (label) =>
    page.getByRole("button", { name: label, exact: true }).tap();
  await tap("暫停");
  const before = await page.evaluate(() => lab.world());
  assert.deepEqual(requests.slice().sort(), ["river-far.glb"]);
  await tap("追蹤");
  // Automatic tracking prefers the near rig. Back out into the middle band.
  await tap("縮小");
  await page.waitForSelector("#rigNotice:enabled", { timeout: 10000 });
  const actor = () =>
    page.evaluate(() => {
      const root = lab.v.scene.transformNodes.find(
        (n) => n.name === "actor" && n.metadata.id === 1,
      );
      return [
        root.metadata.lod,
        root.getChildMeshes().find((m) => m.skeleton)?.skeleton.bones.length,
      ];
    });
  assert.ok(requests.includes("river-mid.glb"));
  assert.deepEqual(await actor(), ["-far", 18]);
  for (let step = 0; step < 3; step++) await tap("放大");
  await page.waitForFunction(() =>
    lab.v.scene.transformNodes.some(
      (n) => n.name === "actor" && n.metadata.id === 1 && n.metadata.lod === "",
    ),
  );
  assert.deepEqual(await actor(), ["", 18]);
  await tap("全園");
  await page.waitForFunction(() =>
    lab.v.scene.transformNodes.some(
      (n) =>
        n.name === "actor" && n.metadata.id === 1 && n.metadata.lod === "-far",
    ),
  );
  assert.deepEqual(await page.evaluate(() => lab.world()), before);
  assert.deepEqual(errors, []);
  console.log("PASS", requests);
} finally {
  await browser.close();
}
