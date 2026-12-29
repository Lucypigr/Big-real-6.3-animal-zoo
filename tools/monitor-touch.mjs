import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/monitor211";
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
p.setDefaultTimeout(120000);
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
  await tap("開設解說");
  await snap("guide");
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
  await tap("放歸並追蹤 $60");
  const initial = (await state()).institute.points;
  await tap("補充 5 份 $75");
  for (let i = 0; i < 3; i++) {
    await p.waitForFunction(
      () => lab.world().institute.monitor.live.remaining === 0,
    );
    await button("食源調查 $25").waitFor();
    const text = await p.locator("section").innerText();
    const task = text.includes("覓食記錄")
      ? "食源調查"
      : text.includes("活動廊道")
        ? "通道巡護"
        : "棲地修復";
    if (!i) await snap("choice");
    await tap(task + " $25");
    if (i === 1) await p.setViewportSize({ width: 844, height: 390 });
  }
  const result = await state();
  assert.equal(result.institute.monitor.completed, 1);
  assert.equal(result.institute.monitor.last.score, 100);
  assert.ok(result.institute.points >= initial + 1);
  await snap("complete");
  assert.deepEqual(errors, []);
  console.log("PASS", result.institute.monitor);
} finally {
  await b.close();
}
