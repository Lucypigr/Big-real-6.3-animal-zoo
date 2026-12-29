import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/mobile50";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(90000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error" || m.text().includes("GL_INVALID"))
      errors.push(m.text().slice(0, 220));
  });
  p.on("dialog", (d) => d.accept());
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  const snap = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  const state = () => p.evaluate(() => lab.world());
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  for (const btn of ["暫停", "存檔", "白腹海鵰園", "追蹤", "特寫"])
    await tap(btn);
  await p.waitForFunction(
    () =>
      lab.v.close &&
      lab.v.scene.isReady() &&
      lab.v.scene.transformNodes.some(
        (n) =>
          n.name === "actor" && n.metadata.id === 1 && n.metadata.lod === "",
      ),
  );
  const initial = await state();
  const count = () => p.evaluate(() => lab.v.engine.postProcesses.length);
  const before = await count();
  await snap("plain");
  await tap("景深");
  await p.waitForFunction(() => lab.v.lens.active && lab.v.scene.isReady());
  await snap("depth");
  async function photo(name) {
    const previous = await p.evaluate(() => [
      lab.v.engine.getRenderWidth(),
      lab.v.engine.getRenderHeight(),
      lab.v.cam.radius,
    ]);
    const download = p.waitForEvent("download");
    await tap("拍照");
    const file = await download;
    assert.match(file.suggestedFilename(), /^霧溪谷-白腹海鵰-1-\d+\.jpg$/);
    const path = out + "/" + name + ".jpg";
    await file.saveAs(path);
    const data = fs.readFileSync(path);
    assert.equal(data.readUInt16BE(0), 0xffd8);
    assert.ok(data.length > 5000);
    const size = await p.evaluate(() => [
      lab.v.engine.getRenderWidth(),
      lab.v.engine.getRenderHeight(),
    ]);
    assert.deepEqual(
      [...size, await p.evaluate(() => lab.v.cam.radius)],
      previous,
    );
    const offset = data.indexOf(Buffer.from([0xff, 0xc0]));
    assert.ok(offset > 0);
    const width = data.readUInt16BE(offset + 7),
      height = data.readUInt16BE(offset + 5);
    assert.equal(Math.max(width, height), 1600);
    assert.equal(width > height, name === "horizontal");
    console.log(name, size, [width, height], data.length);
  }
  await photo("vertical");
  await p.setViewportSize({ width: 844, height: 390 });
  await p.waitForFunction(
    () =>
      lab.v.engine.getRenderWidth() > lab.v.engine.getRenderHeight() &&
      lab.v.lens.active,
  );
  await tap("暮色");
  await snap("dusk");
  await photo("horizontal");
  await tap("景深");
  assert.equal(await count(), before);
  await tap("景深");
  await p.waitForFunction(() => lab.v.lens.active);
  await tap("全園");
  await p.waitForFunction(
    () =>
      !lab.v.close &&
      !lab.v.lens.enabled &&
      document.querySelector("#photo").hidden,
  );
  assert.equal(await count(), before);
  await snap("park");
  assert.deepEqual(await state(), initial);
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await b.close();
}
