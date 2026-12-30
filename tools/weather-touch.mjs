import { toggleDisasters } from "../src/hazards.ts";
import { borrow } from "../src/finance.ts";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { demo, tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/weather161";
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
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  await tap("暫停");
  // Prepare the season and patient only. Damage comes from the regular tick.
  const w = demo("赤狐");
  w.open = false;
  w.time = 1799;
  assert.equal(borrow(w, 3600), "");
  w.climate = { version: 1, region: 4, seed: 3 };
  toggleDisasters(w);
  while (w.time < 3600 && w.hazards?.current?.kind !== "熱浪") tick(w);
  assert.equal(w.hazards.current.kind, "熱浪");
  while (w.time < w.hazards.current.start - 1) tick(w);
  w.animals[0].thirst = 80;
  tick(w);
  assert.equal(w.animals[0].weatherInjury.kind, "熱浪");
  await p.evaluate((s) => {
    Object.assign(lab.world(), s);
    lab.v.rebuild();
  }, w);
  await tap("動物");
  await tap("獸醫巡診");
  await tap("聘請獸醫 $120");
  if (await p.getByRole("button", { name: "返回值班" }).count())
    await tap("返回值班");
  await tap("改為僅預約");
  await tap("冷熱照護");
  await shot("before");
  const money = (await state()).cash;
  await tap("部署溫控 $90");
  assert.equal((await state()).cash, money - 90);
  await tap("批次預約受損個體");
  assert.deepEqual((await state()).vet.orders, [w.animals[0].id]);
  await shot("queued");
  const treated = await advance((s) => s.vet.treatments === 1);
  assert.equal(treated.vet.history.at(-1).finding, "熱浪脫水");
  assert.equal(treated.vet.stock, 1);
  await tap("病歷");
  await p
    .getByText(/熱浪脫水/)
    .first()
    .waitFor();
  await shot("history");
  await tap("預約複診 #" + w.animals[0].id);
  await p.setViewportSize({ width: 844, height: 390 });
  await shot("follow");
  await tap("更多");
  await tap("存檔");
  await tap("存入甲");
  await tap("更多");
  await tap("示範園區");
  await tap("空地新園");
  await tap("更多");
  await tap("存檔");
  await tap("載入甲");
  const loaded = await state();
  assert.deepEqual(loaded.vet.history, treated.vet.history);
  assert.ok(loaded.vet.followUp[w.animals[0].id]);
  const done = await advance((s) => s.vet.checks === 2);
  assert.equal(done.vet.stock, 1);
  assert.equal(done.vet.history.at(-1).finding, "健檢正常");
  assert.deepEqual(errors, []);
  console.log("PASS", done.vet.history);
} finally {
  await b.close();
}
