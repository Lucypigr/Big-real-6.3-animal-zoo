import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/climb-touch";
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
  p.setDefaultTimeout(120000);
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
  // Accelerate only the waits. Use the authoritative simulation for every tick.
  const advance = async (n) => {
    const w = await state();
    for (let i = 0; i < n; i++) tick(w);
    await p.evaluate((snapshot) => {
      Object.assign(lab.world(), snapshot);
      lab.v.rebuild();
    }, w);
  };
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  await tap("暫停");
  for (const [i, name] of ["臺灣獼猴", "日本獼猴", "獅尾獼猴"].entries()) {
    await tap("存檔");
    await tap(name + "園");
    const sim = await state();
    assert.equal(sim.animals[0].species, name);
    const until = i === 1 ? 42 : 104;
    while (
      sim.time < 1200 &&
      !sim.animals.some((a) => a.climb?.elapsed === until)
    )
      tick(sim);
    const subject = sim.animals.find((a) => a.climb?.elapsed === until);
    assert.ok(subject);
    const site = subject.p;
    await advance(sim.time - (await state()).time);
    await tap("營運");
    await tap("動物清單");
    await tap(name + " " + subject.id);
    await p.waitForFunction(() =>
      document.getElementById("needs").textContent.includes("公尺"),
    );
    await shot("height" + i);
    if (i !== 1) {
      await tap("活動紀錄");
      assert.match(await p.locator("#journal").innerText(), /登上樹架/);
      if (i === 0) await shot("record");
      await tap("收起");
    } else {
      await tap("引導下架");
      assert.equal(
        (await state()).animals.find((a) => a.id === subject.id).climb.recall,
        true,
      );
    }
    if (i === 1) {
      await tap("存檔");
      await tap("存入甲");
      const original = await state();
      await tap("空地新園");
      await tap("存檔");
      await tap("載入甲");
      assert.deepEqual(await state(), original);
    }
    await advance(i === 1 ? 45 : 120);
    const w = await state();
    const landed = w.animals.find((a) => a.id === subject.id);
    assert.ok(landed.landed);
    assert.equal(landed.climb, undefined);
    assert.equal(w.canopy.sites[site].uses, 1);
    assert.equal(!!landed.journal?.some((e) => e.kind === "登上樹架"), i !== 1);
    console.log(name, landed.landed, w.cash);
    if (i === 2) {
      await tap("建造");
      await tap("樹棲攀爬架");
      await tap(/預覽觀景線/);
      assert.equal((await state()).cash, w.cash);
      await shot("offer");
      await tap("確認觀景線");
      const built = await state();
      assert.equal(built.cash, w.cash - 300);
      assert.equal(built.land[123].type, "觀景臺");
      await advance(2400);
      assert.ok((await state()).land[123].sightings > 0);
    }
  }
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await b.close();
}
