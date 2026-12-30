import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/site-species";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await b.newPage({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});
const errors = [];
p.on("dialog", (d) => d.accept());
p.on("pageerror", (e) => {
  console.log(e.message);
  errors.push(e.message);
});
p.setDefaultTimeout(75000);
const button = (name) => p.getByRole("button", { name, exact: true });
const tap = async (name) => {
  await button(name).tap();
  console.log(name);
};
const snap = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
const state = () => p.evaluate(() => lab.world());
const done = () =>
  p.waitForFunction(() => lab.world().institute?.current?.due === undefined);
try {
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  await tap("存檔");
  const occupied = process.argv.includes("--resident");
  await tap(occupied ? "赤狐園" : "空地新園");
  await tap("營運");
  await tap("圖鑑與研究");
  const before = await state();
  await p
    .getByRole("searchbox")
    .fill(occupied ? "Vulpes vulpes" : "Gigantspinosaurus");
  await tap(occupied ? "赤狐圖鑑" : "巨刺龍圖鑑");
  await tap("試算成體引進");
  if (!occupied) await tap("雌雄一對");
  const cell = occupied ? 81 : 112;
  await p.waitForTimeout(900);
  const [x, y] = await p.evaluate((i) => {
    const v = lab.v,
      a = v.position(i);
    const pt = a.constructor.Project(
      a,
      v.cam.getWorldMatrix().constructor.Identity(),
      v.scene.getTransformMatrix(),
      v.cam.viewport.toGlobal(innerWidth, innerHeight),
    );
    return [pt.x, pt.y];
  }, cell);
  await p.touchscreen.tap(x, y);
  console.log(x, y);
  await p.waitForTimeout(600);
  await tap("同址比較物種");
  if (occupied) {
    await tap("比較兩天營運");
    await button("選擇赤狐").waitFor();
    const report = await p.locator("section").innerText();
    assert.match(report, /原有 2 隻/);
    assert.match(report, /新引進 [1-9]\d* 次/);
    assert.match(report, /請用圍欄分隔不同物種/);
    assert.equal(await button("選擇北極狐").count(), 0);
    assert.deepEqual(await state(), before);
    await snap("resident");
    await tap("選擇赤狐");
    await p.getByRole("button", { name: /確認引進/ }).tap();
    const after = await state();
    assert.equal(after.animals.length, 3);
    assert.equal(after.animals[2].p, 81);
    assert.equal(after.time, before.time);
    await p.waitForFunction(() => lab.v.scene.isReady());
    await snap("newcomer");
    assert.deepEqual(errors, []);
    console.log("PASS", after.cash);
  } else {
    const text = await p.locator("section").innerText();
    assert.match(text, /含一隻子代需 27 格/);
    assert.match(text, /含一隻子代需 21 格/);
    assert.deepEqual(await state(), before);
    await snap("compare");
    await tap("返回原試算");
    assert.equal(await button("確認引進 $2240").count(), 1);
    await tap("同址比較物種");
    if (process.argv.includes("--study")) {
      await p.route("**/forecast.worker.js*", (route) => route.abort(), {
        times: 1,
      });
      await tap("比較兩天營運");
      await tap("重新試算");
      await tap("返回同址比較");
      await tap("比較兩天營運");
      await button("選擇巴山龍").waitFor();
      assert.deepEqual(await state(), before);
      const report = await p.locator("section").innerText();
      assert.match(report, /不引進/);
      assert.match(report, /新引進 2 隻.*未進食 2 隻/);
      assert.match(report, /引進 \$1840/);
      await snap("report");
      await button("選擇巴山龍").scrollIntoViewIfNeeded();
      await snap("option");
      await tap("選擇巴山龍");
    } else await tap("試算巴山龍");
    assert.equal(await button("確認引進 $1840").count(), 1);
    assert.deepEqual(await state(), before);
    const confirm = p.getByRole("button", { name: /確認引進/ });
    const cost = Number((await confirm.innerText()).split("$")[1]);
    await snap("plan");
    await tap("收合看位置");
    assert.equal(await confirm.count(), 0);
    await snap("site");
    await p.setViewportSize({ width: 844, height: 390 });
    await tap("展開試算");
    await snap("landscape");
    assert.deepEqual(await state(), before);
    await confirm.tap();
    const after = await state();
    assert.equal(after.animals.length, 2);
    assert.equal(after.animals[0].p, cell);
    const other = after.animals[1].p;
    assert.ok(
      Math.hypot((other % 15) - 7, Math.floor(other / 15) - 7) * 3 >= 3.48,
    );
    assert.deepEqual(
      after.animals.map((a) => a.sex),
      ["雌", "雄"],
    );
    assert.equal(before.cash - after.cash, 1840);
    assert.ok(after.animals.every((a) => a.species === "巴山龍"));
    await p.waitForFunction(() => lab.v.scene.isReady());
    assert.deepEqual(
      await p.evaluate(() => [lab.v.following, lab.v.companion]),
      after.animals.map((a) => a.id),
    );
    await snap("pair");
    await tap("存檔");
    await tap("存入甲");
    await tap("空地新園");
    await tap("存檔");
    await tap("載入甲");
    assert.deepEqual(await state(), after);
    assert.deepEqual(errors, []);
    console.log("PASS", cost);
  }
} finally {
  await b.close();
}
