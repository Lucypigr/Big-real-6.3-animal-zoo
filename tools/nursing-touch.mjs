import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/nursing";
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
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(90000);
  const tap = async (name) => {
    console.log(String(name));
    await p
      .getByRole("button", { name, exact: typeof name === "string" })
      .tap();
  };
  const state = () => p.evaluate(() => lab.world());
  const shot = async (name) => {
    assert.ok(
      await p
        .locator("section")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
    await p.screenshot({ path: out + "/" + name + ".jpg" });
  };
  // Run normal simulation ticks outside the renderer to skip waiting on SwiftShader.
  const advance = async (f) => {
    const w = await state();
    for (let n = 0; n < 5000 && !f(w); n++) tick(w);
    assert.ok(f(w), JSON.stringify(w.docent));
    await p.evaluate((s) => {
      const start = lab.frames.length;
      Object.assign(lab.world(), s);
      window.waitFrame = start + 3;
    }, w);
    await p.waitForFunction(() => lab.frames.length >= window.waitFrame);
    return w;
  };
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  await tap("暫停");
  await tap("存檔");
  await tap("赤狐園");
  const family = async () => {
    await tap("營運");
    await tap("繁育與家譜");
  };
  await family();
  await tap("啟用母乳照護");
  assert.ok((await state()).nursing);
  await tap("赤狐 1 · 雌 · 成年");
  await tap("與 雄 2 配對");
  const fed = await advance(
    (w) => w.animals[2]?.journal?.at(-1)?.kind === "接受哺乳",
  );
  await tap("存檔");
  await tap("存入甲");
  await tap("載入甲");
  assert.deepEqual(await state(), fed);
  await family();
  await tap(new RegExp("^赤狐 " + fed.animals[2].id + " ·"));
  const milk = p.getByRole("button", { name: /近期哺乳/ });
  assert.match(await milk.innerText(), /接受母獸 1 哺乳/);
  await milk.scrollIntoViewIfNeeded();
  await shot("journal");
  await milk.tap();
  await p.waitForFunction(() => lab.v.scene.isReady());
  await shot("pair");
  assert.deepEqual(errors, []);
  console.log("PASS", fed.time);
} finally {
  await b.close();
}
