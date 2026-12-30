import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { demo, tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/shade167";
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
  p.setDefaultTimeout(55000);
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
    assert.ok(
      x > 0 && x < 390 && y > 0 && y < 844,
      "planting cell out of view",
    );
    await p.touchscreen.tap(x, y);
  };
  const w = demo("赤狐");
  w.time = 1800;
  w.climate = { version: 1, region: 4, seed: 3 };
  w.animals[0].thirst = 20;
  await p.addInitScript(
    (s) =>
      localStorage.setItem(
        "biosphere.1.乙",
        JSON.stringify({ world: s, date: "2026-12-31" }),
      ),
    w,
  );
  await p.goto((process.env.URL || "http://localhost:4187") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  async function menu(...steps) {
    for (const s of steps) await tap(s);
  }
  await menu("暫停", "更多", "存檔", "載入乙");
  const heatmap = async () => {
    await menu("營運", "環境與設施", "園區熱圖");
    await p.getByLabel("熱圖圖層").selectOption("林蔭避暑");
    await p.getByLabel("定位問題").selectOption("a1");
  };
  await heatmap();
  await tap("啟用林蔭避暑");
  assert.equal((await state()).climate.shade, true);
  assert.match(await p.locator("#spot").innerText(), /減少 0%/);
  await shot("before");
  await tap("前往現場");
  await menu("建造", "地景", "林木 $55");
  await settle();
  await hit("tile", 81);
  await tap("施工並加門 $100");
  await shot("planted");
  await settle();
  const built = await state();
  assert.equal(built.land[81].type, "林木");
  assert.equal(built.cash, w.cash - 100);
  if (await p.getByRole("button", { name: /林木.*完成/ }).count())
    await tap(/林木.*完成/);
  await heatmap();
  assert.match(await p.locator("#spot").innerText(), /減少 17%/);
  await p.locator("#thermal").scrollIntoViewIfNeeded();
  await shot("shade");
  await menu("關閉面板", "更多", "存檔", "存入甲", "載入甲");
  const next = await state();
  assert.equal(next.climate.shade, true);
  assert.equal(next.land[81].type, "林木");
  tick(next);
  assert.ok(Math.abs(next.animals[0].thirst - 20.1532) < 1e-6);
  await p.setViewportSize({ width: 844, height: 390 });
  await heatmap();
  await tap("停用林蔭避暑");
  assert.equal((await state()).climate.shade, undefined);
  await shot("restore");
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await b.close();
}
