import { fresh, hire } from "../src/world.ts";
import { coalForest, expand } from "../src/blueprint.ts";
import { establish, exhibit } from "../src/institute.ts";
import { install, train, launch } from "../src/research.ts";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/cooperation259";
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
  // Accelerate only the waits. Use the authoritative simulation for every tick.
  const advance = async (n) => {
    const w = await state();
    for (let i = 0; i < n; i++) tick(w);
    await p.evaluate((snapshot) => {
      Object.assign(lab.world(), snapshot);
      lab.v.rebuild();
    }, w);
  };
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  await tap("暫停");
  await tap("存檔");
  await tap("空地新園");
  // Precondition only: earn a native publication using the
  // normal station workflow. All federation actions below use touch controls.
  const home = expand(fresh(), 0, false, coalForest).world;
  hire(home, true);
  home.open = true;
  for (const err of [
    establish(home),
    exhibit(home, "楔齒龍"),
    install(home),
    train(home, "自然教育員"),
  ])
    assert.equal(err, "");
  for (let i = 0; i < 600; i++) tick(home);
  assert.equal(launch(home, "生態"), "");
  for (let i = 0; i < 250; i++) tick(home);
  await p.evaluate((snapshot) => {
    Object.assign(lab.world(), snapshot);
    lab.v.rebuild();
  }, home);
  await tap("營運");
  await tap("多園區");
  await tap("開設分園");
  await tap("蘆灣濕地");
  await tap("切換至分園 1 · 蘆灣濕地");
  const parks = async () => {
    await tap("營運");
    await tap("多園區");
  };
  await parks();
  await tap("霧溪谷本園");
  await tap("成果協作");
  await tap("設置研究站 $260");
  await tap("加裝分析室 $120");
  const initial = await state();
  await tap("候補引進棲域解說 $85");
  await advance(10);
  const pending = await state();
  assert.equal(pending.research.queueSources.生態, 0);
  assert.equal(pending.cash, initial.cash);
  assert.equal(pending.institute.materials, 5);
  await shot("waiting");
  await tap("取消合作候補 · 棲域解說");
  assert.equal((await state()).research.queueSources, undefined);
  const tree = async () => {
    for (const name of ["營運", "圖鑑與研究", "園區研究樹"]) await tap(name);
  };
  await tree();
  await tap("生態 · 棲域解說");
  await tap("合作候補 · 霧溪谷本園 $85");
  await shot("source");
  await tap("研究總覽");
  await tap("暫停派案");
  await tap("生態 · 棲域解說");
  await tap("培訓自然教育員 $65");
  await advance(5);
  const mid = await state();
  assert.ok(mid.research.holdQueue);
  assert.equal(mid.research.current, undefined);
  for (const name of ["存檔", "存入甲", "空地新園", "存檔", "載入甲"])
    await tap(name);
  assert.deepEqual(await state(), mid);
  await p.setViewportSize({ width: 844, height: 390 });
  await tree();
  await tap("恢復派案");
  await advance(31);
  const active = await state();
  assert.equal(active.research.current.progress, 30);
  assert.equal(active.research.current.source, 0);
  assert.equal(active.cash, mid.cash - 85);
  assert.equal(active.institute.materials, 4);
  await tap("生態 · 棲域解說");
  await shot("review");
  await advance(30);
  const final = await state();
  assert.equal(final.research.completed[0].source, 0);
  assert.equal(final.institute.materials, 3);
  assert.deepEqual(final.peers, initial.peers);
  await tap("研究總覽");
  await tap("✓ 生態 · 棲域解說");
  await shot("done");
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await b.close();
}
