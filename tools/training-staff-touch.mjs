import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/staff211-touch";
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
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  await tap("暫停");
  await tap("存檔");
  await tap("八景園");
  await tap("營運");
  await tap("安全中心");
  await tap("聘請保全 $90");
  await tap("返回營運");
  await tap("補給排程");
  for (const site of [6, 35, 84])
    await p.locator('[data-station="' + site + '"]').tap();
  await tap("返回營運");
  await tap("員工管理");
  await tap("技能訓練");
  const before = await state();
  await tap(/補給員.*初訓/);
  await tap(/保全.*初訓/);
  const paid = await state();
  assert.equal(paid.cash, before.cash - 160);
  assert.equal(paid.skills.補給員.remaining, 80);
  assert.equal(paid.skills.保全.remaining, 80);
  await shot("studying");
  await tap("存檔");
  await tap("存入甲");
  await tap("載入甲");
  assert.deepEqual(await state(), paid);
  await tap("1×");
  await tap("2×");
  await tap("繼續");
  await p.waitForFunction(
    () => {
      const w = lab.world();
      return (
        w.skills.補給員.practice === 3 &&
        w.keeper.p === 7 &&
        w.keeper.job === null &&
        !w.keeper.path.length
      );
    },
    undefined,
    { timeout: 180000 },
  );
  await tap("暫停");
  const three = await state();
  assert.ok(three.keeper.delivered >= before.keeper.delivered + 3);
  assert.equal(three.skills.保全.rank, 1);
  await tap("營運");
  await tap("員工管理");
  await tap("技能訓練");
  await shot("practiced");
  await tap(/補給員.*進階/);
  assert.equal((await state()).cash, three.cash - 140);
  await tap("繼續");
  await p.waitForFunction(() => lab.world().skills.補給員.rank === 2);
  await tap("暫停");
  await shot("cleared");
  assert.deepEqual(errors, []);
  console.log(
    "PASS",
    before.keeper.delivered,
    three.keeper.delivered,
    (await state()).skills,
  );
} finally {
  await b.close();
}
