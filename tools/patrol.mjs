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
  await shot("river");
  await tap("返回巡查");
  await p.locator('[data-animal="374"]').tap();
  assert.match(await p.locator("section").innerText(), /史前推定/);
  assert.match(await p.locator("section").innerText(), /同高直線草地/);
  await shot("haast");
  assert.deepEqual(await state(), before);
  await tap("全園");
  await tap("存檔");
  await tap("空地新園");
  await tap("照護");
  await tap("灣鱷 $500");
  const point = await p.evaluate(() => {
    const v = lab.v,
      vec = v.position(112);
    const pt = vec.constructor.Project(
      vec,
      v.cam.getWorldMatrix().constructor.Identity(),
      v.scene.getTransformMatrix(),
      v.cam.viewport.toGlobal(innerWidth, innerHeight),
    );
    return [pt.x, pt.y];
  });
  await p.touchscreen.tap(...point);
  const placed = await state();
  assert.equal(placed.animals[0].p, 112);
  await tap("營運");
  await tap("福利巡查");
  assert.match(await p.locator("#patrol").innerText(), /需照護 1/);
  await p.locator("[data-animal]").tap();
  await tap("建議選址");
  await shot("plan");
  await tap("取消選址");
  assert.deepEqual(await state(), placed);
  await tap("建議選址");
  await tap("建池塘 $80");
  assert.equal((await state()).cash, placed.cash - 80);
  await tap("建議選址");
  await tap("建食臺 $90");
  const equipped = await state();
  assert.equal(equipped.cash, placed.cash - 170);
  assert.equal(equipped.land.filter((l) => l.type === "食臺").length, 1);
  assert.match(await p.locator("#advice").innerText(), /連通至少 2 格同高池塘/);
  await tap("建議選址");
  await tap("建池塘 $80");
  const finished = await state();
  assert.equal(finished.cash, 5250);
  assert.equal(finished.land.filter((l) => l.type === "池塘").length, 2);
  assert.match(await p.locator("#advice").innerText(), /目前各項需求穩定/);
  await shot("built");
  await tap("全園");
  await tap("1×");
  await tap("2×");
  await tap("繼續");
  await p.waitForFunction(() =>
    ["飲水", "進食"].every((kind) =>
      lab.world().animals[0].journal?.some((e) => e.kind === kind),
    ),
  );
  await tap("暫停");
  const fed = await state();
  assert.equal(fed.land.find((l) => l.type === "食臺").stock, 9);
  await p.setViewportSize({ width: 844, height: 390 });
  await tap("營運");
  await tap("福利巡查");
  await p.locator("[data-animal]").tap();
  await shot("landscape");
  await tap("照護檢查");
  await tap("活動紀錄");
  assert.match(await p.locator("#journal").innerText(), /進食/);
  assert.match(await p.locator("#journal").innerText(), /飲水/);
  await shot("fed");
  await tap("收起");
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), fed);
  assert.deepEqual(errors, []);
  console.log("PASS", fed.time, fed.cash, fed.animals[0].journal);
} finally {
  await b.close();
}
