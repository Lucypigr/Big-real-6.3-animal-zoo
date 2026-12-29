import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/counter62";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  p.setDefaultTimeout(90000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  const state = () => p.evaluate(() => lab.world());
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  const shot = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  await tap("存檔");
  await tap("八景園");
  const before = await state();
  const open = async (i) => {
    await tap("營運");
    await tap("即時營運圖");
    await p.locator('[data-site="' + i + '"]').tap();
    await tap("看現場");
    await p.waitForFunction(() =>
      lab.v.scene.meshes.some((m) => m.name === "nameboard" && !m.isVisible),
    );
  };
  await open(6);
  await shot("tea");
  const frames = await p.evaluate(() => {
    const w = lab.world(),
      v = lab.v,
      c = w.land[6],
      old = c.service;
    const guest = v.scene.transformNodes.find(
      (n) => n.name === "actor" && n.metadata.id === c.queue[0],
    );
    const angles = [];
    try {
      for (const t of [8, 18, 22, 26, 32, 35]) {
        c.service = t;
        v.engine.beginFrame();
        v.draw(0, 0);
        v.engine.endFrame();
        angles.push([
          t,
          Math.min(
            ...guest
              .getChildMeshes()
              .filter((m) => m.name === "visitor-arm")
              .map((m) => m.rotation.x),
          ),
          v.engine
            .getRenderingCanvas()
            .toDataURL("image/jpeg", 0.95)
            .split(",")[1],
        ]);
      }
    } finally {
      c.service = old;
    }
    return angles;
  });
  for (const [t, a, data] of frames) {
    fs.writeFileSync(out + "/" + t + ".jpg", Buffer.from(data, "base64"));
    console.log(t, a);
  }
  assert.ok(frames[0][1] > -0.1 && frames[3][1] < -1 && frames[5][1] > -0.15);
  await tap("全園");
  const restored = async () =>
    p.waitForFunction(
      () =>
        lab.v.scene.meshes
          .filter((m) => m.name === "nameboard")
          .every((m) => m.isVisible) &&
        lab.v.scene.meshes
          .filter((m) => m.metadata?.deck !== undefined)
          .every((m) => m.getTotalIndices() === m.subMeshes[0].indexCount),
    );
  await restored();
  await open(51);
  await p.waitForFunction(() =>
    lab.v.scene.meshes.some(
      (m) =>
        m.metadata?.deck === 51 &&
        m.getTotalIndices() > m.subMeshes[0].indexCount,
    ),
  );
  await shot("deck");
  await tap("縮小");
  await tap("縮小");
  await restored();
  await shot("restored");
  assert.deepEqual(before, await state());
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await b.close();
}
