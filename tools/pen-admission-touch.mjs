import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const split = process.env.SPLIT === "1";
const out = process.env.OUT || "/tmp/pen91";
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
p.setDefaultTimeout(25000);
const button = (name) => p.getByRole("button", { name, exact: true });
const tap = async (name) => {
  await button(name).tap();
  console.log(name);
};
const snap = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
const state = () => p.evaluate(() => lab.world());
try {
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  await tap("存檔");
  await tap("草原試養園");
  await tap("營運");
  await tap("圖鑑與研究");
  const before = await state();
  await tap("普氏野馬圖鑑");
  await tap("試算成體引進");
  await tap("雌雄一對");
  const cell = 81;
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
  console.log(await p.locator("section").innerText());
  assert.deepEqual(await state(), before);
  if (split) {
    await tap("比較分開落腳");
    await button("返回引進試算").waitFor({ timeout: 90000 });
    const scores = await p.locator("section").innerText();
    console.log(scores);
    assert.match(scores, /92\.7/);
    assert.match(scores, /17\.5/);
    await snap("split");
    await p.getByRole("button", { name: /另選 J6、G6/ }).tap();
    await snap("split-detail");
    await tap("預覽 J6、G6");
    assert.deepEqual(await state(), before);
  }
  await tap("比較擴欄與取食");
  await button("返回引進試算").waitFor({ timeout: 90000 });
  const list = await p.locator("section").innerText();
  console.log(list);
  assert.match(list, split ? /17\.5/ : /92.7/);
  assert.match(list, /南側優先 · 合計 \$1410/);
  await snap("compare");
  await p.getByRole("button", { name: /南側優先 · 合計/ }).tap();
  await snap("detail");
  await tap("預覽 南側擴欄");
  assert.deepEqual(await state(), before);
  await tap("收合看位置");
  await snap("site");
  await tap("展開試算");
  await p.getByRole("button", { name: /確認擴欄及引進/ }).tap();
  const after = await state();
  assert.deepEqual(
    after.animals.slice(2).map((a) => a.p),
    split ? [84, 81] : [81, 80],
  );
  assert.equal(after.animals.length, 4);
  assert.equal(before.cash - after.cash, 1410);
  for (const i of [171, 172]) assert.equal(after.land[i].type, "草地");
  for (const i of [186, 187]) assert.equal(after.land[i].type, "圍欄");
  assert.equal(after.time, before.time);
  await p.setViewportSize({ width: 844, height: 390 });
  await p.waitForFunction(() => lab.v.scene.isReady());
  await snap("horses");
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), after);
  assert.deepEqual(errors, []);
  console.log("PASS", before.cash - after.cash);
} finally {
  await b.close();
}
