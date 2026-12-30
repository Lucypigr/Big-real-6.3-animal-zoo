import { marketPark } from "../src/expansion.ts";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/route168";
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
  p.setDefaultTimeout(60000);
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
  const settle = () =>
    p.evaluate(async () => {
      for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame);
    });
  const initial = marketPark();
  initial.climate = { version: 1, region: 4, seed: 3 };
  initial.seed = 497;
  await p.addInitScript(
    (w) =>
      localStorage.setItem(
        "biosphere.1.乙",
        JSON.stringify({ world: w, date: "2026-12-31" }),
      ),
    initial,
  );
  await p.goto((process.env.URL || "http://127.0.0.1:4187") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  const menu = async (...names) => {
    for (const name of names) await tap(name);
  };
  await menu("暫停", "更多", "存檔", "載入乙");
  const w = await state();
  assert.equal(w.land.length, 2025);
  for (let i = 0; i < 360; i++) tick(w);
  await p.evaluate((w) => Object.assign(lab.world(), w), w);
  await menu("更多", "存檔", "存入甲", "載入甲");
  for (const [i, name] of ["赤狐 4", "灣鱷 2"].entries()) {
    if (i) await p.setViewportSize({ width: 844, height: 390 });
    await menu("動物", "動物清單", name, "活動紀錄");
    await settle();
    const detail = await p.locator("section").innerText();
    console.log(detail.slice(0, 300));
    assert.match(detail, /飲水/);
    assert.match(detail, /進食/);
    if (i) {
      const row = p.locator("#journal li").filter({ hasText: "飲水" }).first();
      await row.scrollIntoViewIfNeeded();
      await p.waitForFunction(() => {
        const s = document.querySelector("section").getBoundingClientRect();
        return Array.from(document.querySelectorAll("#journal li")).some(
          (li) => {
            const r = li.getBoundingClientRect();
            return (
              li.innerText.includes("飲水") &&
              r.height > 0 &&
              r.top >= s.top &&
              r.bottom <= s.bottom
            );
          },
        );
      });
      await settle();
    }
    await shot(i ? "croc" : "fox");
    await tap("關閉面板");
  }
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await b.close();
}
