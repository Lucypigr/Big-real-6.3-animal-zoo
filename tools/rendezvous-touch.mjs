import { tick } from "../src/world.ts";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  p.setDefaultTimeout(90000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  const button = (name) => p.getByRole("button", { name, exact: true });
  const tap = async (name) => {
    console.log(name);
    await button(name).tap();
  };
  const state = () => p.evaluate(() => lab.world());
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  await tap("暫停");
  const species = process.env.SPECIES || "普氏野馬";
  const sync = async (w) => {
    await p.evaluate((w) => {
      Object.assign(lab.world(), w);
      window.nextFrame = lab.frames.length + 2;
    }, w);
    await p.waitForFunction(() => lab.frames.length >= window.nextFrame);
  };
  const shot = (name) =>
    p.screenshot({
      path: (process.env.OUT || "/tmp") + "/" + species + name + ".jpg",
    });
  await tap("存檔");
  await tap(species === "普氏野馬" ? "草原試養園" : species + "園");
  const w = await state();
  while (w.time < 300) tick(w);
  await sync(w);
  await tap("營運");
  await tap("繁育與家譜");
  await tap(species + " 1 · 雌 · 成年");
  await tap("與 雄 2 配對");
  await tap("觀察配對雙方");
  await p.waitForFunction(() =>
    document.querySelector("output").innerText.includes("＋"),
  );
  const live = await state();
  const dam = live.animals[0];
  assert.equal(dam.brood.sire, 2);
  while (!dam.brood.laid && live.time < 6300) {
    tick(live);
    if (dam.contact?.peer === 2 && live.time - dam.contact.since === 4) break;
  }
  assert.ok(dam.contact && !dam.brood.laid);
  await sync(live);
  await p.waitForFunction(() => lab.v.scene.isReady());
  await shot("同框");
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), live);
  const family = async () => {
    await tap("營運");
    await tap("繁育與家譜");
    await p.getByRole("button", {name: species + " 1 · 雌 · "}).tap();
  };
  await family();
  await p.getByText(/連續接觸 0.5/).waitFor({ timeout: 30000 });
  await p.getByText(/連續接觸 0.5/).scrollIntoViewIfNeeded();
  await shot("接觸");
  await tap("觀察配對雙方");
  for (let i = 0; i < 5; i++) tick(live);
  assert.equal(dam.brood.laid, live.time);
  await sync(live);
  await p.setViewportSize({ width: 844, height: 390 });
  await family();
  await p
    .getByText(/中 · 尚餘/)
    .first()
    .waitFor({ timeout: 30000 });
  await p.getByText(/中 · 尚餘/).first().scrollIntoViewIfNeeded();
  await shot("孕育");
  assert.deepEqual(errors, []);
  console.log("PASS", species, live.time);
} finally {
  await browser.close();
}
