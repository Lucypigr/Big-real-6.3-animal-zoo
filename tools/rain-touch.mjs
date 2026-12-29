import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/rain102";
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
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  const state = () => p.evaluate(() => lab.world());
  const shot = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  const wet = () =>
    p.evaluate(() => lab.v.scene.getMeshByName("rain").isEnabled());
  await tap("暫停");
  await tap("存檔");
  await tap("示範園");
  await tap("營運");
  await tap("陣雨");
  assert.ok(await wet());
  assert.equal((await state()).rainUntil, undefined);
  await tap("降雨 90 秒");
  assert.equal((await state()).rainUntil, 900);
  await shot("start");
  await tap("1×");
  await tap("2×");
  await tap("繼續");
  await p.waitForFunction(() =>
    lab.world().animals.some((a) => a.action === "雨中潛伏"),
  );
  await tap("暫停");
  const before = await state();
  assert.ok(
    before.time < 900 &&
      before.animals.some((a) => a.journal?.some((e) => e.kind === "雨中潛伏")),
  );
  console.log("rain", before.time, before.guests.length);
  await shot("wait");
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  assert.ok(!(await wet()));
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), before);
  assert.ok(await wet());
  await p.waitForFunction(() =>
    lab.v.scene.meshes.some(
      (m) => m.name === "visitor-slicker" && m.isEnabled(),
    ),
  );
  await tap("營運");
  await tap("營運");
  await p.setViewportSize({ width: 800, height: 500 });
  await p.evaluate(() => {
    const { cam, position } = lab.v;
    const target = position(52);
    target.y += 1;
    cam.setTarget(target);
    cam.alpha = 1.09;
    cam.radius = 4;
    cam.beta = 1.39;
  });
  await p.waitForTimeout(2200);
  await shot("cape");
  await p.setViewportSize({ width: 390, height: 844 });
  await tap("營運");
  await tap("動物清單");
  const id = before.animals.find((a) =>
    a.journal?.some((e) => e.kind === "雨中潛伏"),
  ).id;
  await tap("灣鱷 " + id);
  await tap("活動紀錄");
  assert.match(await p.locator("#journal").innerText(), /雨中潛伏/);
  await shot("record");
  await tap("收起");
  await tap("營運");
  await tap("提早放晴");
  assert.equal((await state()).rainUntil, undefined);
  assert.ok(!(await wet()));
  await p.waitForFunction(
    () =>
      !lab.v.scene.meshes.some(
        (m) => m.name === "visitor-slicker" && m.isEnabled(),
      ),
  );
  await tap("降雨 90 秒");
  await tap("繼續");
  await p.waitForFunction(() => !lab.world().rainUntil);
  await tap("暫停");
  assert.ok(!(await wet()));
  assert.ok((await state()).time >= before.time + 900);
  await shot("end");
  assert.deepEqual(errors, []);
  console.log("clear", (await state()).time);
} finally {
  await b.close();
}
