import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(90000);
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  const state = () => p.evaluate(() => lab.world());
  await tap("暫停");
  await tap("存檔");
  await tap("空地新園");
  const plan = async () => {
    await tap("建造");
    await tap("八區藍圖");
  };
  await plan();
  assert.ok(
    await p
      .getByRole("button", { name: "興建第 1 期 · $3500" })
      .evaluate((el) => {
        const r = el.getBoundingClientRect();
        return document.elementFromPoint(r.x + 10, r.bottom - 2) === el;
      }),
  );
  await p.screenshot({ path: "/tmp/plan24.jpg" });
  await tap("興建第 1 期 · $3500");
  assert.equal((await state()).cash, 2500);
  await tap("營運");
  await tap("聘請補給員");
  await tap("門票設定");
  await tap("門票 $35");
  await tap("返回營運");
  await tap("開園");
  await tap("營運");
  await tap("1×");
  await tap("2×");
  await tap("繼續");
  await p.waitForFunction(() => lab.world().time >= 950);
  await tap("暫停");
  const saved = await state();
  console.log(saved.time, saved.cash, saved.sales, saved.views, saved.pricing);
  assert.ok(
    saved.cash >= 2720 &&
      saved.sales &&
      saved.views &&
      saved.pricing.fee === 35,
  );
  await plan();
  await tap("興建第 2 期 · $2720");
  assert.equal((await state()).cash, saved.cash - 2720);
  await tap("存檔");
  await tap("示範園含幼體");
  await tap("八景園");
  const snapshot = await state();
  assert.equal(new Set(snapshot.animals.map((a) => a.species)).size, 8);
  assert.equal(snapshot.animals.length, 9);
  await p.waitForFunction(() =>
    lab
      .world()
      .animals.every((a) =>
        lab.v.scene.transformNodes.some(
          (m) =>
            m.name === "actor" &&
            m.metadata.id === a.id &&
            m.getChildMeshes().some((c) => c.skeleton),
        ),
      ),
  );
  await p.screenshot({ path: "/tmp/park24.jpg" });
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), snapshot);
  await p.setViewportSize({ width: 390, height: 844 });
  await tap("營運");
  await tap("展區客流");
  const rows = p.locator("button[data-deck]");
  assert.equal(await rows.count(), 8);
  console.log(await rows.allTextContents());
  await p.screenshot({ path: "/tmp/traffic24.jpg" });
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
