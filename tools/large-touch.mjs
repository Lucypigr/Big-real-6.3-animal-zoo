import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT;
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await b.newPage({
  viewport: { width: 844, height: 390 },
  hasTouch: true,
  isMobile: true,
});
const errors = [];
p.on("pageerror", (e) => {
  errors.push(e.message);
  console.error(e.stack?.slice(0, 300));
});
p.on("dialog", (d) => d.accept());
p.setDefaultTimeout(30000);
const tap = async (...names) => {
  for (const name of names) {
    console.log(name);
    await p.getByRole("button", { name, exact: true }).tap();
  }
};
const shot = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
const title = () => p.locator("#heading").textContent();
const settle = () =>
  p.evaluate(async () => {
    for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame);
  });
const hit = async (kind, id) => {
  const [x, y] = await p.evaluate(
    ([kind, id]) => {
      const { v } = lab;
      const actor = v.scene.transformNodes.find(
        (n) => n.name === "actor" && n.metadata?.id === id && n.isEnabled(),
      );
      const a = kind === "actor" ? actor.position.clone() : v.position(id);
      a.y += kind === "actor" ? (id < 0 ? 0.7 : 0.26) : 0.65;
      const s = a.constructor.Project(
        a,
        v.cam.getWorldMatrix().constructor.Identity(),
        v.scene.getTransformMatrix(),
        v.cam.viewport.toGlobal(innerWidth, innerHeight),
      );
      return [s.x, s.y];
    },
    [kind, id],
  );
  console.log(kind, id, x, y);
  await p.touchscreen.tap(x, y);
};
const size = () => p.evaluate(() => lab.world().land.length);
const measure = async (label) => {
  await settle();
  await shot(label);
  console.log(
    label,
    await p.evaluate(async () => {
      const begin = performance.now();
      for (let i = 0; i < 12; i++) await new Promise(requestAnimationFrame);
      return {
        ms: (performance.now() - begin) / 12,
        guests: lab.world().guests.length,
        animals: lab.world().animals.length,
        tiles: lab.world().land.length,
      };
    }),
  );
};
try {
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  await tap("暫停", "全園");
  await measure("original");
  await tap("建造", "園區擴地", "擴建至 30×30");
  assert.equal(await size(), 900);
  await tap("建造", "撤銷");
  assert.equal(await size(), 225);
  await tap("建造", "重做");
  assert.equal(await size(), 900);
  await tap("更多", "示範園區", "雙谷大園", "全園");
  await measure("valley");
  await tap("建造", "園區擴地", "擴建至 45×45");
  assert.equal(await size(), 2025);
  await tap("建造", "園區擴地", "俯瞰全園");
  await measure("expanded");
  await p.setViewportSize({ width: 390, height: 844 });
  await tap("建造", "園區擴地", "B1 · W8");
  await settle();
  await shot("east");
  await tap("建造", "遊客服務設施");
  await shot("shelf");
  await p.getByRole("button", { name: /^茶屋 \$/ }).tap();
  await tap("↻ 入口朝南", "↻ 入口朝西", "↻ 入口朝北", "↻ 入口朝東");
  await settle();
  await hit("tile", 278);
  await settle();
  await shot("preview");
  await hit("tile", 278);
  assert.equal(await p.evaluate(() => lab.world().land[278].rear), 293);
  await tap("更多", "存檔", "存入甲");
  await shot("save");
  await tap("載入甲");
  assert.equal(await size(), 2025);
  assert.equal(await p.evaluate(() => lab.world().land[293].wingOf), 278);
  await tap("建造", "園區擴地", "B1 · W8");
  await settle();
  await shot("built");
  await tap("研究","圖鑑與研究","設置研究站 $260","建造","園區擴地","入口後勤區");
  await settle();await shot("campus");assert.ok(await p.evaluate(()=>!!lab.world().institute));
  assert.deepEqual(errors, []);
  console.log("PASS");
} catch (e) {
  console.log(
    await p
      .locator("body")
      .innerText()
      .then((t) => t.slice(0, 380)),
  );
  await shot("error");
  throw e;
} finally {
  await b.close();
}
