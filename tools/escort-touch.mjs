import { tick } from "../src/world.ts";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/escort256";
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
  await tap("救援 $65");
  await tap("1×");
  await tap("2×");
  await tap("繼續");
  await done();
  await tap("檢疫 $40");
  await done();
  if ((await state()).institute.current.phase === "待治療") {
    await tap("康復 $55");
    await done();
  }
  await tap("暫停");
  await tap("專員護送");
  const before = await state();
  const target = [110, 125, 140, 155, 95, 96, 97, 98, 99].find((q) => {
    const w = structuredClone(before);
    if (dispatch(w, q)) return false;
    for (let i = 0; i < 400 && w.institute.escort; i++) tick(w);
    return w.animals.length === before.animals.length + 1;
  });
  assert.ok(target);
  await p.waitForTimeout(700);
  const [x, y] = await p.evaluate((q) => {
    const v = lab.v,
      vec = v.position(q),
      V = vec.constructor,
      r = V.Project(
        vec,
        v.cam.getWorldMatrix().constructor.Identity(),
        v.scene.getTransformMatrix(),
        v.cam.viewport.toGlobal(innerWidth, innerHeight),
      );
    return [r.x, r.y];
  }, target);
  console.log(target, x, y);
  await p.touchscreen.tap(x, y);
  assert.equal((await state()).institute.escort?.target, target);
  async function travel(stop, name) {
    const w = await state();
    let n = 0;
    while (!stop(w.institute.escort) && n++ < 400) tick(w);
    assert.ok(n < 400);
    await p.evaluate((s) => {
      Object.assign(lab.world(), s);
      window.readyAt = lab.frames.length + 4;
    }, w);
    await p.waitForFunction(
      () => lab.frames.length >= window.readyAt && lab.v.scene.isReady(),
    );
    console.log(name, n, w.institute.last);
    await snap(name);
    return w;
  }
  const mid = await travel((e) => e.p === 37 && e.t > 0.4, "walk");
  for (const name of ["存檔", "存入甲", "空地新園", "存檔", "載入甲"])
    await tap(name);
  assert.deepEqual(await state(), mid);
  for (const name of ["營運", "圖鑑與研究", "追蹤護送專員"]) await tap(name);
  await travel((e) => e.work === 10, "door");
  await travel((e) => e.delivered && e.p === 51, "return");
  const end = await travel((e) => !e, "end");
  assert.equal(end.animals.length, before.animals.length + 1);
  assert.equal(end.animals.at(-1).species, "赤狐");
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await b.close();
}
import { dispatch } from "../src/transfer.ts";
