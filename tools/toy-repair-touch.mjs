import { park, advance } from "./repair-park.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/enrichment-stills";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("dialog", (d) => d.accept());
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(90000);
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  const ready = () => p.waitForFunction(() => window.lab?.frames.length > 2);
  await ready();
  const by = (name) => p.getByRole("button", { name, exact: true });
  const tap = async (name) => {
    try {
      await by(name).tap({ timeout: 22000 });
    } catch (e) {
      await snap("error");
      throw e;
    }
  };
  const snap = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  const state = () => p.evaluate(() => lab.world());
  const show = async (w, rebuild = false) =>
    p.evaluate(
      ({ w, rebuild }) => {
        const old = lab.world();
        for (const k of Object.keys(old)) if (!(k in w)) delete old[k];
        Object.assign(old, w);
        if (rebuild) lab.v.rebuild();
      },
      { w, rebuild },
    );
  await tap("暫停");
  await tap("存檔");
  await tap("空地新園");
  await show(park(), true);
  const buttons = async (...items) => {
    for (const name of items) {
      console.log(name);
      await tap(name);
    }
  };
  const enable = "自動檢修 · 每次 1 零件",
    cancel = "取消自動檢修";
  await buttons(
    "營運",
    "員工管理",
    "招募維護員 $90",
    "跟拍維護員",
    "建造",
    "棲地富化",
    enable,
    cancel,
    enable,
  );
  assert.ok((await state()).enrichment[112].autoRepair);
  const visibleStatus = async () =>
    assert.ok(
      await p.locator("[data-toy-site]").evaluate((el) => {
        const box = el.getBoundingClientRect(),
          panel = el.parentElement.getBoundingClientRect();
        return box.top >= panel.top - 1 && box.bottom <= panel.bottom + 1;
      }),
    );
  await visibleStatus();
  await snap("ready");
  await tap("觀察 H8");
  const w = advance(await state(), (w) => w.personnel.staff.work === 10);
  assert.equal(w.personnel.staff.p, 97);
  assert.equal(w.enrichment[112].uses, 16);
  await show(w);
  await buttons(
    "存檔",
    "存入甲",
    "空地新園",
    "存檔",
    "載入甲",
    "建造",
    "棲地富化",
    cancel,
  );
  assert.match(await p.locator("section").innerText(), /工單執行中/);
  await visibleStatus();
  await snap("locked");
  await tap("觀察 H8");
  const done = advance(
    await state(),
    (w) => w.enrichment[112].uses === 17,
    1800,
  );
  assert.equal(done.enrichment[112].serviced, 16);
  assert.equal(done.personnel.stock, 2);
  assert.equal(done.personnel.repairs, 1);
  assert.ok(done.keeper.delivered > 0);
  await show(done);
  await buttons("建造", "棲地富化", cancel);
  assert.equal((await state()).enrichment[112].autoRepair, undefined);
  await visibleStatus();
  await snap("done");
  assert.deepEqual(errors, []);
  console.log("PASS", w.time, done.time, done.cash);
} finally {
  await browser.close();
}
