import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/intro88";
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
const done = () =>
  p.waitForFunction(() => lab.world().institute?.current?.due === undefined);
try {
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  await tap("存檔");
  await tap("赤狐園");
  await tap("營運");
  await tap("圖鑑與研究");
  const before = await state();
  await p.getByRole("searchbox").fill("Vulpes vulpes");
  await tap("赤狐圖鑑");
  await tap("試算成體引進");
  await tap("雌雄一對");
  await tap("取消並返回圖鑑");
  assert.deepEqual(await state(), before);
  await tap("返回圖鑑");
  assert.equal(await p.getByRole("searchbox").inputValue(), "Vulpes vulpes");
  await tap("赤狐圖鑑");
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
  assert.equal(after.animals.length, 4);
  assert.equal(after.animals[2].p, cell);
  assert.deepEqual(
    after.animals.slice(2).map((a) => a.sex),
    ["雌", "雄"],
  );
  assert.equal(before.cash - after.cash, cost);
  await p.waitForFunction(() => lab.v.scene.isReady());
  assert.deepEqual(
    await p.evaluate(() => [lab.v.following, lab.v.companion]),
    after.animals.slice(2).map((a) => a.id),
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
} finally {
  await b.close();
}
