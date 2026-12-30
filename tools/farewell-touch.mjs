import { lifespan, windowTicks, quietRemaining } from "../src/lifetime.ts";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { demo, tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/farewell162";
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
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(22000);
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
    for (let n = 0; n < 2400 && !f(w); n++) tick(w);
    assert.ok(f(w), JSON.stringify(w.vet));
    await p.evaluate((s) => {
      const start = lab.frames.length;
      Object.assign(lab.world(), s);
      window.waitFrame = start + 3;
    }, w);
    await p.waitForFunction(() => lab.frames.length >= window.waitFrame);
    return w;
  };
  const w = demo("赤狐");
  w.open = false;
  const end = lifespan(w.animals[0]);
  w.time = end - windowTicks;
  await p.addInitScript(
    (s) =>
      localStorage.setItem(
        "biosphere.1.乙",
        JSON.stringify({ world: s, date: "2026-12-30" }),
      ),
    w,
  );
  await p.goto((process.env.URL || "http://localhost:4187") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  async function menu(...steps) {
    for (const s of steps) await tap(s);
  }
  const memorial = () => menu("動物", "繁育與家譜", "生命紀念簿");
  await menu(
    "暫停",
    "更多",
    "存檔",
    "載入乙",
    "動物",
    "獸醫巡診",
    "聘請獸醫 $120",
    "改為僅預約",
  );
  await memorial();
  await menu(
    "開啟自然壽命",
    "確認開啟 · 離世後不會復生",
    "安寧訪視",
    "開啟安寧訪視",
    "預約訪視 #1",
  );
  assert.deepEqual((await state()).vet.orders, [1]);
  await shot("queue");
  const live = await advance((s) => s.animals[0].farewellAt !== undefined);
  assert.equal(quietRemaining(live, live.animals[0]), 600);
  assert.equal(live.vet.stock, 2);
  await p
    .getByText(/提早休息剩/)
    .first()
    .waitFor();
  assert.equal(await p.getByText(/已排入獸醫候診/).count(),0);
  await shot("visit");
  await menu(
    "返回生命紀念簿",
    "更多",
    "存檔",
    "存入甲",
    "更多",
    "存檔",
    "載入乙",
  );
  assert.equal((await state()).life, undefined);
  await menu("更多", "存檔", "載入甲");
  assert.deepEqual(await state(), live);
  await p.setViewportSize({ width: 844, height: 390 });
  const last = await advance((s) => s.time === end);
  assert.equal(
    last.life.records[0].animal.farewellAt,
    live.animals[0].farewellAt,
  );
  await memorial();
  await tap("赤狐 #1 · 高齡紀念");
  await p
    .getByText(/最後一次安寧訪視/)
    .first()
    .waitFor();
  await shot("memory");
  assert.deepEqual(errors, []);
  console.log("PASS", w.time, live.time, last.time);
} finally {
  await b.close();
}
