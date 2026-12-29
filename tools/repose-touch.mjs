import { demo, tick } from "../src/world.ts";
import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/repose-touch45";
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
  const world = demo("哈斯特鷹");
  while (world.time < 2000 && world.animals[0].action !== "休息") tick(world);
  for (let i = 0; i < 15; i++) tick(world);
  assert.equal(world.animals[0].timer, 55);
  const chooser = p.waitForEvent("filechooser");
  await tap("匯入");
  await (
    await chooser
  ).setFiles({
    name: "repose.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({ date: new Date().toISOString(), world }),
    ),
  });
  await p.waitForFunction((t) => lab.world().time === t, world.time);
  const frame = async () => {
    await tap("追蹤");
    await tap("特寫");
    await p.waitForFunction(
      () =>
        lab.v.close &&
        lab.v.scene.isReady() &&
        lab.v.scene.meshes.some(
          (m) =>
            m.name === "eyelids" &&
            m.isEnabled() &&
            m.parent?.isDescendantOf(
              lab.v.scene.transformNodes.find(
                (n) => n.name === "actor" && n.metadata.id === 1,
              ),
            ),
        ),
    );
    assert.deepEqual(await state(), JSON.parse(JSON.stringify(world)));
  };
  await frame();
  await shot("from-save");
  await tap("暮色");
  await shot("sunset");
  await tap("存檔");
  await tap("存入甲");
  await p.reload();
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  await tap("存檔");
  await tap("載入甲");
  await frame();
  await shot("reloaded");
  await tap("繼續");
  await p.waitForFunction(() => lab.world().animals[0].action !== "休息");
  await tap("暫停");
  await shot("awake");
  const end = await state();
  assert.ok(end.animals[0].journal.some((e) => e.kind === "休息"));
  await tap("全園");
  assert.deepEqual(errors, []);
  console.log("PASS", world.time, end.time, end.animals[0].action);
} finally {
  await b.close();
}
