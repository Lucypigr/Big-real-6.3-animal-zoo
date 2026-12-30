import { tick } from "../src/world.ts";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const dir = process.env.OUT || "/tmp/lesson029";
fs.mkdirSync(dir, { recursive: true });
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
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(120000);
  const tap = async (name) => {
    console.log(name);
    await p.getByRole("button", { name, exact: true }).tap();
  };
  const menu = async () => {
    await tap("營運");
    await tap("兩站觀察課");
  };
  const state = () => p.evaluate(() => lab.world());
  const snap = (name) => p.screenshot({ path: dir + "/" + name + ".jpg" });
  try {
    await p.goto(process.env.URL + "/?lab&gl2");
    await p.waitForFunction(() => window.lab?.frames.length > 3);
    await tap("暫停");
    await tap("存檔");
    const fox = process.argv.includes("--fox");
    await tap(fox ? "雙狐觀察園" : "三棲谷地");
    await menu();
    await tap("設置研究站 $260");
    const select = (name, value) =>
      p.getByLabel(name, { exact: true }).selectOption(value);
    await select("主題", "古今對照");
    if (fox) {
      const before = await state();
      await tap("尋找符合主題的兩站");
      assert.match(await p.locator("#courseStatus").innerText(), /目前沒有/);
      await select("主題", "相似體型辨識");
      await select("起點", "98");
      await tap("尋找符合主題的兩站");
      assert.match(await p.locator("#courseStatus").innerText(), /9 格/);
      assert.deepEqual(await state(), before);
      await snap("suggest");
      await tap("開始觀察課");
    } else {
      await select("起點", "98");
      await tap("開始觀察課");
      assert.match(await p.locator("#courseStatus").innerText(), /兩座不同/);
      await select("終點", "142");
      await tap("開始觀察課");
    }
    await tap("印製 8 本 $40");
    assert.equal((await state()).cash, fox ? 2050 : 170);
    await snap("plan");
    async function progress(done) {
      const w = await state();
      while (w.time < 1500 && !done(w)) tick(w);
      assert.ok(done(w));
      await p.evaluate((s) => {
        const w = lab.world();
        Object.assign(w.institute.course, s.institute.course);
        Object.assign(w.institute, s.institute, { course: w.institute.course });
        Object.assign(w, s, { institute: w.institute });
      }, w);
      await p.waitForTimeout(700);
    }
    if (fox) await progress((w) => w.institute.course.roster.length);
    else {
      await tap("1×");
      await tap("2×");
      await tap("繼續");
      await p.waitForFunction(
        () => lab.world().institute.course.roster.length > 0,
      );
      await tap("暫停");
    }
    if (fox) {
      await tap("暫緩發冊");
      assert.match(await p.locator("#courseStatus").innerText(), /暫緩發冊中/);
      await snap("hold");
    }
    const live = await state();
    console.log(live.time, live.institute.course);
    assert.ok(live.institute.course.roster.length);
    await tap("存檔");
    await tap("存入甲");
    await tap("空地新園");
    await tap("存檔");
    await tap("載入甲");
    assert.deepEqual(await state(), live);
    await menu();
    if (fox) {
      await progress((w) => !w.institute.course.roster.length);
      const held = (await state()).institute.course;
      assert.equal(held.completed, 1);
      assert.equal(held.available, 7);
      await tap("恢復發冊");
    }
    if (fox)
      await progress(
        (w) =>
          w.institute.course.completed === 8 &&
          w.reviews.some((r) => r.fieldCourse),
      );
    else {
      await tap("繼續");
      await p.waitForFunction(
        () => lab.world().institute.course.completed === 8,
      );
      await tap("暫停");
    }
    const w = await state();
    assert.equal(w.institute.points, 2);
    assert.ok(
      w.reviews.some((r) => r.fieldCourse && r.learned && r.views === 2),
    );
    await p.locator("#course").scrollIntoViewIfNeeded();
    await snap("report");
    await p.setViewportSize({ width: 844, height: 390 });
    await p.getByText(/最近一次結業紀錄/).scrollIntoViewIfNeeded();
    await snap("notes");
    await tap("停止發冊");
    await tap("開始觀察課");
    await tap("印製 8 本 $40");
    assert.equal((await state()).institute.course.available, 8);
    if (fox) {
      await progress((w) => w.institute.course.roster.length > 0);
      await tap("停止發冊");
      assert.match(await p.locator("#courseMiss").innerText(), /途中停課/);
      await p.locator("#courseMiss").scrollIntoViewIfNeeded();
      await snap("reason");
    }
    await tap("查看終點");
    await snap("deck");
    assert.deepEqual(errors, []);
    console.log("PASS", w.time, w.institute.course);
  } catch (e) {
    await snap("error");
    throw e;
  }
} finally {
  await browser.close();
}
