import { expandPark } from "../src/expansion.ts";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fresh, edit, hire, tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/dock164";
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
  p.setDefaultTimeout(22000);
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
    assert.ok(f(w), JSON.stringify(w.keeper));
    await p.evaluate((s) => {
      const start = lab.frames.length;
      Object.assign(lab.world(), s);
      window.waitFrame = start + 3;
    }, w);
    await p.waitForFunction(() => lab.frames.length >= window.waitFrame);
    return w;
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
    await p.touchscreen.tap(x, y);
  };
  const w = expandPark(expandPark(fresh()));
  hire(w, true);
  assert.ok(!edit(w, 52, "員工道"));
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
  await p.evaluate(() => lab.v.visitSite(22));
  await settle();
  await menu("建造", "遊客服務設施", /^茶屋 \$/);
  await settle();
  await hit("tile", 22);
  await settle();
  await shot("preview");
  await hit("tile", 22);
  assert.equal((await state()).land[22].rear, 37);
  const staff = () => menu("營運", "員工與後勤");
  await staff();
  await tap("補給通道檢查");
  await shot("access");
  await tap(/茶屋.*後門卸貨/);
  await staff();
  await menu("補給排程", "批次派送 1 站", "關閉面板");
  assert.equal((await state()).keeper.requested, 22);
  const mid = await advance((w) => w.keeper.work > 0);
  assert.equal(mid.keeper.p, 52);
  await p.setViewportSize({ width: 844, height: 390 });
  await staff();
  await menu("補給通道檢查", /茶屋.*後門卸貨/);
  await settle();
  await shot("delivery");
  await menu("更多", "存檔", "存入甲", "載入甲");
  assert.equal((await state()).keeper.work, mid.keeper.work);
  const result = await advance((w) => w.keeper.delivered === 1);
  assert.equal(result.land[22].stock, 20);
  assert.deepEqual(errors, []);
  console.log(
    "passed",
    result.land.length,
    mid.keeper.p,
    result.land[22].stock,
  );
} finally {
  await b.close();
}
