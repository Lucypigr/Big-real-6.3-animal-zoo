import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/field2";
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
p.setDefaultTimeout(60000);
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
  await tap("設置研究站 $260");
  await tap("園內");
  await tap("赤狐圖鑑");
  await tap("開設解說");
  await snap("guide");
  await tap("救援 $65");
  const pending = await state();
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), pending);
  await tap("營運");
  await tap("圖鑑與研究");
  await tap("查看赤狐委託");
  await tap("1×");
  await tap("2×");
  await tap("繼續");
  await done();
  await tap("檢疫 $40");
  await done();
  if ((await state()).institute.current.phase === "待治療") {
    await snap("ward");
    await tap("康復 $55");
    await done();
  }
  await tap("暫停");
  await snap("ready");
  await p.setViewportSize({ width: 844, height: 390 });
  await tap("轉入園區");
  const before = await state();
  const cell = before.land.findIndex(
    (c, k) =>
      k % 15 === 5 &&
      Math.floor(k / 15) >= 6 &&
      Math.floor(k / 15) <= 10 &&
      c.type === "草地" &&
      !before.animals.some((a) => a.p === k || a.path.includes(k)),
  );
  assert.ok(cell >= 0);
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
  const after = await state();
  assert.equal(after.animals.length, 3);
  assert.equal(after.cash, before.cash);
  assert.equal(after.institute.current, undefined);
  assert.equal(after.animals.at(-1).rearedSince, after.time);
  await p.waitForFunction(
    () =>
      lab.v.scene.isReady() &&
      lab.v.scene.transformNodes.some(
        (m) =>
          m.name === "actor" &&
          m.metadata.id === lab.world().animals.at(-1).id &&
          m.metadata.lod === "",
      ),
  );
  await snap("intake");
  await tap("營運");
  await tap("圖鑑與研究");
  await tap("史前");
  await tap("基龍圖鑑");
  await tap("發掘 $80");
  await tap("繼續");
  await done();
  await button("考證 $60").waitFor();
  await snap("fossil");
  await tap("考證 $60");
  await done();
  await tap("補充 5 份 $75");
  await tap("培育 $125");
  await done();
  if ((await state()).institute.current.phase === "培育中止") {
    await tap("培育 $125");
    await done();
  }
  await tap("檢疫 $40");
  await done();
  if ((await state()).institute.current.phase === "待治療") {
    await tap("康復 $55");
    await done();
  }
  await tap("轉送保護區");
  assert.ok(
    (await state()).institute.cases.some(
      (r) => r.species === "基龍" && r.restored === 1,
    ),
  );
  await p.waitForFunction(() =>
    lab.world().institute.cases.some((n) => n.lessons > 0),
  );
  await snap("reserve");
  assert.deepEqual(errors, []);
  console.log((await state()).institute);
} catch (e) {
  await snap("error");
  console.log((await state())?.institute);
  throw e;
} finally {
  await b.close();
}
