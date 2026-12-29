import { fresh, hire } from "../src/world.ts";
import { coalForest, expand } from "../src/blueprint.ts";
import { establish, exhibit, commission, nextTask } from "../src/institute.ts";
import { install, train, launch } from "../src/research.ts";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/alliance-touch";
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
  // Precondition only: earn a native publication and clear intake using the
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
  while (nextTask(home, "赤狐")) {
    assert.equal(commission(home, "赤狐", nextTask(home, "赤狐")), "");
    while (home.institute.current.due) tick(home);
  }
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
  await tap("本園經營政策");
  await tap("救護增援");
  await tap("返回園區清單");
  await tap("霧溪谷本園");
  await tap("成果協作");
  await tap("設置研究站 $260");
  await tap("加裝分析室 $120");
  await tap("培訓自然教育員 $65");
  await tap("引進棲域解說 $85");
  await advance(30);
  assert.equal(
    await p.getByRole("button", { name: "引進棲域解說 $85" }).count(),
    0,
  );
  await shot("publication");
  const before = await state();
  assert.equal(before.research.current.progress, 30);
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), before);
  await advance(30);
  assert.equal((await state()).research.completed[0].source, 0);
  await parks();
  await tap("霧溪谷本園");
  await tap("資金互助");
  await tap("自留 $1500");
  await shot("support");
  await tap("返回分園資料");
  await tap("切換至霧溪谷本園");
  await parks();
  await tap("分園 1 · 蘆灣濕地");
  await tap("聯合保育");
  await tap("確認聯合保育 $130");
  await tap("切換至分園 1 · 蘆灣濕地");
  await tap("營運");
  await tap("圖鑑與研究");
  await tap("查看赤狐委託");
  await tap("檢疫 $55");
  await advance(53);
  await tap("返回圖鑑");
  await tap("查看赤狐委託");
  if ((await state()).institute.current.phase === "待治療") {
    await tap("康復 $70");
    await advance(75);
    await tap("返回圖鑑");
    await tap("查看赤狐委託");
  }
  await tap("原棲地放歸");
  const cleared = await state();
  assert.equal(cleared.institute.points, 1);
  assert.equal(cleared.peers[0].institute.points, home.institute.points + 1);
  await advance(600 - cleared.time);
  const end = await state();
  assert.equal(end.district.grant.paid, 500);
  assert.equal(end.peers[0].time, home.time);
  await p.setViewportSize({ width: 844, height: 390 });
  await parks();
  await tap("保育履歷");
  await shot("history");
  assert.deepEqual(errors, []);
  console.log(
    "PASS",
    end.time,
    end.district.policy,
    end.district.grant,
    end.peers[0].district.pledges,
  );
} finally {
  await b.close();
}
