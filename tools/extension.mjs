import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT;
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
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  const shot = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  const state = () => p.evaluate(() => lab.world());
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  await tap("暫停");
  await tap("存檔");
  await tap("八景園");
  const before = await state();
  await tap("營運");
  await tap("福利巡查");
  assert.equal(await p.locator("[data-animal]").count(), 9);
  await p.waitForFunction(() => lab.v.scene.isReady());
  await shot("patrol");
  await p.locator('[data-animal="375"]').tap();
  assert.match(await p.locator("#advice").innerText(), /擴充活動區 1 格/);
  await tap("擴地選址");
  await shot("preview");
  assert.deepEqual(await state(), before);
  await tap("取消選址");
  assert.deepEqual(await state(), before);
  await tap("擴地選址");
  await tap("擴地 1 格 $145");
  const done = await state();
  assert.equal(done.cash, before.cash - 145);
  assert.match(await p.locator("#advice").innerText(), /目前各項需求穩定/);
  await p.waitForFunction(() => lab.v.scene.isReady());
  await shot("done");
  await tap("返回巡查");
  assert.match(await p.locator("#patrol").innerText(), /留意 1　穩定 8/);
  assert.match(await p.locator('[data-animal="375"]').innerText(), /穩定/);
  assert.match(await p.locator('[data-animal="204"]').innerText(), /體力偏低/);
  await tap("全園");
  await p.setViewportSize({ width: 844, height: 390 });
  await tap("建造");
  await tap("八區藍圖");
  assert.match(await p.locator("section").innerText(), /八區已建成/);
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), done);
  await p.waitForFunction(
    () =>
      lab.v.scene.isReady() &&
      lab
        .world()
        .animals.every((a) =>
          lab.v.scene.transformNodes.some(
            (n) =>
              n.name === "actor" &&
              n.metadata.id === a.id &&
              n.getChildMeshes().some((c) => c.skeleton),
          ),
        ),
  );
  await shot("overview");
  await tap("營運");
  await tap("福利巡查");
  assert.match(await p.locator("#patrol").innerText(), /留意 1　穩定 8/);
  assert.match(await p.locator('[data-animal="375"]').innerText(), /穩定/);
  assert.match(await p.locator('[data-animal="204"]').innerText(), /體力偏低/);
  await shot("stable");
  assert.deepEqual(errors, []);
  console.log("PASS", before.cash, done.cash, done.animals.length);
} finally {
  await b.close();
}
