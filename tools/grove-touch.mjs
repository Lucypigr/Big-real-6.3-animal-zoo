import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/grove-touch";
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
  p.setDefaultTimeout(120000);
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
  await tap("建造");
  await tap("樹冠猴園");
  await shot("quote");
  await tap(/^臺灣獼猴 ·/);
  assert.equal((await state()).cash, 1133);
  await tap("營運");
  await tap("開園");
  await advance(291);
  const onBridge = await state();
  assert.equal(onBridge.animals[1].climb.cross.ticks, 45);
  await tap("動物清單");
  await tap("臺灣獼猴 2");
  await p.waitForFunction(() =>
    document.getElementById("needs").textContent.includes("穿越樹冠"),
  );
  await p.waitForFunction(() =>
    lab.v.scene.transformNodes.some(
      (n) =>
        n.name === "actor" && n.metadata?.id === 2 && n.metadata?.lod === "",
    ),
  );
  await shot("cross");
  const xyz = await p.evaluate(() =>
    lab.v.scene.transformNodes
      .find((n) => n.name === "actor" && n.metadata?.id === 2)
      .position.asArray(),
  );
  console.log(xyz);
  assert.ok(Math.abs(xyz[1] - 2.28) < 0.01);
  assert.ok(Math.abs(xyz[2] - 4.5) < 0.13);
  await tap("引導下架");
  await tap("存檔");
  await tap("存入甲");
  const recalled = await state();
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), recalled);
  await advance(45);
  const arrived = await state();
  assert.equal(arrived.animals[1].p, 156);
  assert.equal(arrived.treetop.lines[1].uses, 1);
  await tap("營運");
  await tap("動物清單");
  await tap("臺灣獼猴 2");
  await tap("活動紀錄");
  assert.match(await p.locator("#journal").innerText(), /跨架抵達/);
  await shot("arrival");
  await tap("收起");
  await advance(93);
  const end = await state();
  assert.equal(end.animals[1].landed, 429);
  assert.equal(end.canopy.sites[156].uses, 1);
  await tap("建造");
  await tap("樹棲攀爬架");
  await tap("樹冠棧道");
  await shot("report");
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await b.close();
}
