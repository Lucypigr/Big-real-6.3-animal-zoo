import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/survey-touch";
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
  const snap = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  await tap("暫停");
  await tap("存檔");
  await tap("空地新園");
  await tap("建造");
  await tap("八區藍圖");
  await tap("興建第 1 期 · $3500");
  await tap("營運");
  await tap("水電管網");
  await tap("簽約啟用 $120");
  await tap("營運");
  await tap("園區熱圖");
  const layer = p.getByLabel("熱圖圖層");
  await layer.selectOption("水電");
  const before = await state();
  await snap("grid");
  await tap("接通管線 $12");
  assert.equal((await state()).cash, before.cash - 12);
  await tap("接通管線 $36");
  assert.equal((await state()).cash, before.cash - 48);
  await snap("repair");
  const settled = await state();
  for (const name of [
    "氣候",
    "視野",
    "擁塞",
    "水質",
    "安全",
    "補給",
    "干擾",
    "福利",
  ])
    await layer.selectOption(name);
  assert.deepEqual(await state(), settled);
  await p.setViewportSize({ width: 844, height: 390 });
  const box = await p.locator("#thermal").boundingBox();
  const a = settled.animals.at(-1);
  await p
    .locator("#thermal")
    .tap({
      position: {
        x: (((a.p % 15) + 0.5) * box.width) / 15,
        y: ((Math.floor(a.p / 15) + 0.5) * box.height) / 15,
      },
    });
  assert.ok(
    (await p.locator("#spot").innerText()).includes(a.species + " " + a.id),
  );
  await snap("welfare");
  await tap("檢查個體");
  await p.locator("#advice").waitFor();
  assert.deepEqual(errors, []);
  console.log("OK", settled.cash);
} finally {
  await b.close();
}
