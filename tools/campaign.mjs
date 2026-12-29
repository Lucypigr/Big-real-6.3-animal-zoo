import fs from "node:fs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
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
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  const state = () => p.evaluate(() => lab.world());
  await tap("暫停");
  await tap("存檔");
  await tap("空地新園");
  const plan = async () => {
    await tap("建造");
    await tap("八區藍圖");
  };
  const out = process.env.OUT || "/tmp/park65";
  fs.mkdirSync(out, { recursive: true });
  const shot = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  const stages = [];
  const prices = [3500, 2720, 2670, 2940];
  assert.equal((await state()).animals.length, 0);
  for (const [index, cost] of prices.entries()) {
    if (index) {
      await tap("繼續");
      await p.waitForFunction((n) => lab.world().cash >= n, cost + 480, {
        timeout: 360000,
      });
      await tap("暫停");
    }
    const before = await state();
    await plan();
    assert.match(
      await p.locator("#phaseFunds").textContent(),
      new RegExp("完工餘額 \\$" + (before.cash - cost)),
    );
    await shot("plan" + index);
    await tap("興建第 " + (index + 1) + " 期 · $" + cost);
    const w = await state();
    assert.equal(w.cash, before.cash - cost);
    assert.equal(w.animals.length, 3 + index * 2);
    stages.push({
      time: w.time,
      cash: w.cash,
      spent: w.spent,
      views: w.views,
      sales: w.sales,
      tickets: w.tickets,
      delivered: w.keeper?.delivered ?? 0,
    });
    console.log(index + 1, stages.at(-1));
    await tap("營運");
    if (!index) await tap("聘請補給員");
    if (index === 0 || index === 2) {
      await tap("門票設定");
      const old = await state();
      await tap("試算 60 秒收支");
      const fee = index === 0 ? 35 : 45;
      const row = p.locator('[data-forecast="' + fee + '"]');
      await p.waitForSelector("[data-forecast]:enabled");
      assert.deepEqual(await state(), old);
      if (index === 0) assert.match(await row.textContent(), /淨增 \$342/);
      await shot("forecast" + index);
      await row.tap();
      assert.equal((await state()).pricing.fee, fee);
      await tap("返回營運");
    }
    if (!index) await tap("開園");
    await tap("營運");
    if (!index) {
      await tap("1×");
      await tap("2×");
      await plan();
      assert.match(await p.locator("#phaseFunds").textContent(), /還差 \$220/);
      await tap("興建第 2 期 · $2720");
      assert.equal((await state()).cash, 2500);
      await tap("返回建造");
      await tap("建造");
    }
  }
  await tap("繼續");
  await p.waitForFunction(
    () =>
      lab
        .world()
        .land.filter((c) => c.type === "觀景臺")
        .every((c) => c.sightings > 0),
    undefined,
    { timeout: 150000 },
  );
  await tap("暫停");
  const complete = await state();
  assert.equal(new Set(complete.animals.map((a) => a.species)).size, 8);
  assert.ok(
    complete.tickets &&
      complete.sales &&
      complete.keeper.delivered &&
      complete.animals.every((a) => a.health > 90),
  );
  assert.equal(
    complete.cash,
    6000 + complete.tickets + complete.sales - complete.spent,
  );
  await tap("存檔");
  await tap("存入甲");
  await p.reload();
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  await tap("暫停");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), complete);
  await shot("restored");
  await plan();
  await p.getByText("八區已建成", { exact: true }).waitFor();
  await shot("complete");
  await tap("營運");
  await tap("建園指引");
  await shot("guide");
  const guide = await p.locator("#guide").textContent();
  const report = {
    stages,
    guide,
    time: complete.time,
    cash: complete.cash,
    tickets: complete.tickets,
    sales: complete.sales,
    spent: complete.spent,
    delivered: complete.keeper.delivered,
    health: complete.animals.map((a) => a.health),
    decks: complete.land
      .filter((c) => c.type === "觀景臺")
      .map((c) => c.sightings),
  };
  fs.writeFileSync(out + "/run.json", JSON.stringify(report, null, 2));
  assert.deepEqual(errors, []);
  console.log(report);
} finally {
  await b.close();
}
