import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/pond-review";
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
  p.setDefaultTimeout(35000);
  const tap = async (name) => {
    console.log(String(name));
    await p
      .getByRole("button", { name, exact: typeof name === "string" })
      .tap();
  };
  const state = () => p.evaluate(() => lab.world());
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
  await p.goto((process.env.URL || "http://localhost:4267") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  await tap("暫停");
  await tap("存檔");
  await tap("雙鱸共棲池");
  assert.equal((await state()).animals.length, 6);
  const before = await state();
  for (const name of ["營運", "動物清單", "河鱸 1", "同池巡查"])
    await tap(name);
  const check = async (name) => {
    await p.waitForFunction(
      () =>
        lab.v.scene.isReady() &&
        lab.v.school.length === 6 &&
        document.querySelectorAll(".fish-tag").length === 6,
    );
    const tags = await p.evaluate(() =>
      [...document.querySelectorAll(".fish-tag")].map((b) => {
        const { x, y } = b.getBoundingClientRect();
        return [
          b.innerText,
          b.dataset.badge,
          document.elementFromPoint(x + 22, y + 22) === b,
        ];
      }),
    );
    console.log(name, tags);
    const { animals } = await state();
    for (const [id, badge, hit] of tags) {
      const a = animals.find((m) => m.id === Number(id));
      assert.ok(hit);
      assert.equal(
        badge,
        a.health < 100 ? "傷" : a.hunger > 75 ? "餓" : a.species[0],
      );
    }
    await p.screenshot({ path: out + "/" + name + ".jpg" });
  };
  await check("six");
  assert.deepEqual(await state(), before);
  await tap("追蹤黃鱸 4");
  await p.waitForFunction(() => lab.v.following === 4 && !lab.v.school.length);
  await tap("巡診");
  await tap("聘請獸醫 $120");
  await tap("預約巡診");
  assert.deepEqual((await state()).vet.orders, [4]);
  await tap("取消預約");
  assert.deepEqual((await state()).vet.orders, []);
  await tap("預約巡診");
  await tap("追蹤個體");
  await p.setViewportSize({ width: 844, height: 390 });
  await tap("巡查");
  await check("wide");
  await advance((w) => w.vet.checks === 1);
  assert.equal((await state()).vet.history[0].id, 4);
  await check("home");
  assert.ok((await state()).animals[5].health < 100);
  await tap("追蹤黃鱸 6 健康受損");
  await tap("巡診");
  await tap("預約巡診");
  assert.deepEqual((await state()).vet.orders, [6]);
  await tap("追蹤個體");
  const treated = await advance((w) => w.vet.checks === 2);
  assert.equal(treated.vet.history[1].id, 6);
  assert.equal(treated.vet.history[1].outcome, "已治療");
  assert.equal(treated.animals[5].health, 100);
  console.log(treated.vet.history);
  await tap("巡查");
  await check("treated");
  await tap("全園");
  await p.waitForFunction(
    () => !document.querySelector(".fish-tag") && !lab.v.inspectingPond,
  );
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await b.close();
}
