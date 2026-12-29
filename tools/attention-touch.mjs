import { demo, tick } from "../src/world.ts";
import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/attention49";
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
  const world = demo("黑鳶");
  while (world.time < 264) tick(world);
  assert.equal(world.animals[1].action, "巡遊");
  const chooser = p.waitForEvent("filechooser");
  await tap("匯入");
  await (
    await chooser
  ).setFiles({
    name: "attention.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({ date: new Date().toISOString(), world }),
    ),
  });
  await p.waitForFunction((t) => lab.world().time === t, world.time);
  const frame = async () => {
    await tap("追蹤");
    await tap("追蹤");
    await tap("特寫");
    await p.waitForFunction(
      () =>
        lab.v.close &&
        lab.v.scene.isReady() &&
        lab.v.scene.transformNodes.some(
          (n) =>
            n.name === "actor" && n.metadata.id === 2 && n.metadata.lod === "",
        ),
    );
    assert.deepEqual(await state(), JSON.parse(JSON.stringify(world)));
    return p.evaluate(() =>
      lab.v.scene.transformNodes
        .find((n) => n.name === "actor" && n.metadata.id === 2)
        .getChildMeshes()
        .find((m) => m.skeleton)
        .skeleton.bones.find((b) => b.name === "head")
        .getTransformNode()
        .rotationQuaternion.asArray(),
    );
  };
  const first = await frame();
  await shot("first");
  await tap("存檔");
  await tap("存入甲");
  await p.reload();
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  await tap("存檔");
  await tap("載入甲");
  const second = await frame();
  assert.deepEqual(first, second);
  await shot("second");
  await tap("繼續");
  await p.waitForFunction(() => lab.world().time >= 282);
  await tap("暫停");
  await shot("resume");
  await tap("全園");
  assert.deepEqual(errors, []);
  console.log("PASS", world.time, (await state()).time, first);
} finally {
  await b.close();
}
