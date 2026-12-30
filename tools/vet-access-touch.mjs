import { enclosure } from "./vet-enclosure.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick, gate } from "../src/world.ts";
const out = process.env.OUT || "/tmp/vet-touch";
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
  p.setDefaultTimeout(45000);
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
  await p.evaluate(
    (w) => {
      Object.assign(lab.world(), w);
      lab.v.rebuild();
    },
    enclosure("錦鯉", 2, true),
  );
  const open = async () => {
    await tap("營運");
    await tap("獸醫巡診");
  };
  await open();
  await tap("聘請獸醫 $120");
  await tap("改為僅預約");
  const combined = !!process.env.COMBINED;
  if (combined) await tap("工作區 · 全園");
  await tap("水質追蹤");
  await tap("批次預約受損個體");
  let before = await state();
  assert.deepEqual(before.vet.orders, []);
  await shot("blocked");
  await tap("查看 #1");
  await tap("檢查巡診通路");
  if (combined) {
    assert.equal(before.vet.zone, "西區");
    assert.equal(
      await p.getByRole("button", { name: /確認加門|加門並預約/ }).count(),
      0,
    );
    await shot("outside");
    await tap("切換全園並重算");
    before.vet.zone = "全園";
    assert.deepEqual(await state(), before);
  }
  await tap("查看診察點");
  await shot("preview");
  await tap("取消施工");
  assert.deepEqual(await state(), before);
  await tap("檢查巡診通路");
  await tap(combined ? "加門並預約 1 隻 $90" : "確認加門 $90");
  const built = await state();
  assert.deepEqual(built.vet.orders, combined ? [1] : []);
  assert.equal(before.cash - built.cash, 90);
  for (const n of [37, 52]) assert.equal(built.land[n].type, "工作門");
  await tap("建造");
  await tap("撤銷");
  assert.deepEqual(await state(), before);
  await tap("建造");
  await tap("重做");
  assert.deepEqual(await state(), built);
  await open();
  await tap("水質追蹤");
  await tap("批次預約受損個體");
  assert.deepEqual((await state()).vet.orders, [1]);
  await advance(125);
  const exam = await state();
  console.log(exam.vet.status, exam.vet.staff.p, exam.vet.progress);
  assert.ok(exam.vet.progress > 0);
  for (const label of ["存檔", "存入甲", "空地新園", "存檔", "載入甲"])
    await tap(label);
  assert.deepEqual(await state(), exam);
  await advance(35);
  const end = await state();
  assert.equal(end.vet.stock, 1);
  assert.equal(end.vet.treatments, 1);
  assert.equal(end.animals[0].health, 100);
  await p.setViewportSize({ width: 844, height: 390 });
  await open();
  await tap("病歷");
  await shot("done");
  assert.deepEqual(errors, []);
  console.log("PASS", end.vet.history);
} finally {
  await b.close();
}
