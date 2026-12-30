import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/strata260";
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
  await tap("存檔");
  for (const [i, name] of ["基龍", "喙嘴翼龍", "普通魚龍"].entries()) {
    if (i) await tap("存檔");
    await tap("空地新園");
    for (const label of [
      "營運",
      "圖鑑與研究",
      "設置研究站 $260",
      "史前",
      name + "圖鑑",
      "化石探索地圖",
      "派隊 $80",
      "返回物種頁",
      "返回圖鑑",
      "返回營運",
    ])
      await tap(label);
    const w = await advance((w) => w.institute.current.due - w.time === 60);
    const c = w.institute.current;
    assert.equal(c.dig.site, i);
    const survey = sectionFor(w.institute.seed, c.attempt, i);
    await tap("回覆調查隊");
    assert.ok(
      await p
        .locator(".digChart button")
        .evaluateAll((nodes) =>
          nodes.every(
            (n) => n.scrollWidth <= n.clientWidth + 1 && n.clientHeight < 52,
          ),
        ),
    );
    const rows = p.locator(".bedSample");
    assert.equal(await rows.count(), 3);
    assert.ok(
      await p.getByRole("button", { name: "選層後確認試掘" }).isDisabled(),
    );
    await rows.nth((survey.answer + 1) % 3).tap();
    await rows.nth(survey.answer).tap();
    assert.equal((await state()).cash, w.cash);
    const label = "試掘" + survey.layers[survey.answer] + " $35";
    await p.getByRole("button", { name: label }).scrollIntoViewIfNeeded();
    await shot("layers" + i);
    await tap(label);
    const mid = await state();
    assert.equal(mid.cash, w.cash - 35);
    assert.equal(mid.institute.materials, 4);
    assert.equal(mid.institute.current.dig.row, survey.answer);
    assert.match(await p.locator("section").innerText(), /線索吻合/);
    if (!i) {
      for (const button of ["存檔", "存入甲", "空地新園", "存檔", "載入甲"])
        await tap(button);
      assert.deepEqual(await state(), mid);
      await tap("營運");
    } else {
      for (const button of ["返回物種頁", "返回圖鑑", "返回營運"])
        await tap(button);
    }
    const end = await advance((w) => !w.institute.current.due);
    assert.equal(end.time, 140);
    assert.equal(end.institute.digs[0].row, survey.answer);
    if (i === 2) await p.setViewportSize({ width: 844, height: 390 });
    await tap("圖鑑與研究");
    await tap("調查手記");
    assert.match(await p.locator("section").innerText(), /線索吻合/);
    await p.locator("section").evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    await shot("record" + i);
    await tap("查閱" + name);
  }
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await b.close();
}
import { sectionFor } from "../src/strata.ts";
