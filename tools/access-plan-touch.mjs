import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/plan-stills";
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
  p.setDefaultTimeout(45000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  const state = () => p.evaluate(() => lab.world());
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  const shot = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  const { demo, edit } = await import("../src/world.ts");
  const world = demo();
  assert.equal(edit(world, 64, "拆除"), "");
  assert.equal(edit(world, 64, "圍欄"), "");
  await p.addInitScript(
    (world) =>
      localStorage.setItem(
        "biosphere.1.甲",
        JSON.stringify({ world, date: "2026-12-30" }),
      ),
    world,
  );
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  for (const name of ["暫停", "存檔", "載入甲", "營運", "補給通道檢查"]) {
    console.log(name);
    await tap(name);
  }
  const before = await state();
  await shot("preview");
  await tap("加裝 1 扇門 $45");
  const after = await state();
  assert.equal(after.land[66].type, "工作門");
  assert.equal(before.cash - after.cash, 45);
  await tap("建造");
  await tap("撤銷");
  assert.equal((await state()).land[66].type, "圍欄");
  if (!(await p.getByRole("button", { name: "重做", exact: true }).count()))
    await tap("建造");
  await tap("重做");
  assert.equal((await state()).cash, after.cash);
  await p.setViewportSize({ width: 844, height: 390 });
  for (const name of ["存檔", "存入甲", "載入甲", "營運", "補給通道檢查"]) {
    console.log(name);
    await tap(name);
  }
  assert.equal((await state()).land[66].type, "工作門");
  assert.match(await p.locator("#accessPlan").innerText(), /沒有中斷/);
  await shot("done");
  assert.deepEqual(errors, []);
  if (process.env.PARK) {
    const fixture = JSON.parse(fs.readFileSync(process.env.PARK));
    await p.evaluate(
      (world) =>
        localStorage.setItem(
          "biosphere.1.乙",
          JSON.stringify({ world, date: "2026-12-30" }),
        ),
      fixture,
    );
    for (const name of [
      "存檔",
      "載入乙",
      "營運",
      "補給排程",
      "巡迴補給 $180",
      "返回營運",
      "補給通道檢查",
    ]) {
      console.log(name);
      await tap(name);
    }
    await shot("detours");
    await tap("加開卸貨通道 $180");
    const ready = await state();
    assert.equal(fixture.cash - ready.cash, 360);
    for (const tile of [58, 91, 148, 198])
      assert.equal(ready.land[tile].type, "工作門");
    assert.deepEqual(errors, []);
  }
  console.log("PASS");
} finally {
  await b.close();
}
