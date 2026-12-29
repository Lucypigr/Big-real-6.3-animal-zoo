import { catalog } from "../src/fauna.ts";
import { extinct } from "../src/institute.ts";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";

const out = process.env.OUT || "/tmp/roster-touch";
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
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  await tap("暫停");
  await tap("存檔");
  const query = p.getByLabel("搜尋物種"),
    mode = p.getByLabel("篩選物種");
  const count = () => p.locator(".roster-search small").innerText();
  assert.equal(await count(), Object.keys(catalog).length + " 種符合");
  await mode.selectOption("史前");
  assert.equal(
    await count(),
    Object.keys(catalog).filter(extinct).length + " 種符合",
  );
  await query.fill("Addax");
  assert.match(await count(), /找不到/);
  await tap("清除篩選");
  await query.fill("羚");
  assert.equal(await count(), "3 種符合");
  await query.scrollIntoViewIfNeeded();
  await shot("demo");
  await tap("旋角羚園");
  const w = await state();
  assert.equal(w.animals[0].species, "旋角羚");
  await tap("照護");
  await query.fill("ADDAX");
  assert.equal(await count(), "1 種符合");
  await tap("引進雌性");
  assert.equal(await query.inputValue(), "ADDAX");
  await query.scrollIntoViewIfNeeded();
  await shot("adopt");
  await tap("旋角羚 $694");
  const [x, y] = await p.evaluate(() => {
    const r = lab.v.lessonPoint(96);
    return [r.x, r.y];
  });
  console.log(x, y);
  await p.touchscreen.tap(x, y);
  const after = await state();
  console.log(after.animals.map((a) => [a.p, a.species, a.sex]));
  assert.equal(after.animals.length, 3);
  assert.equal(after.animals[2].sex, "雌");
  assert.equal(after.cash, w.cash - 694);
  await shot("group");
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await b.close();
}
