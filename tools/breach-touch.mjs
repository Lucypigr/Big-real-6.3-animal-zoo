import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/breach-touch";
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
  const until = async (goal) => {
    const w = await state();
    for (let i = 0; i < 2000 && !goal(w); i++) tick(w);
    assert.ok(goal(w), JSON.stringify(w.watch));
    await p.evaluate(
      (snapshot) => Object.assign(lab.world(), snapshot) && null,
      w,
    );
    await p.waitForFunction((time) => lab.world().time === time, w.time);
    console.log(w.time, w.watch.incident?.stage, w.personnel.wear[66]);
    return w;
  };
  await p.goto((process.env.URL || "http://127.0.0.1:4173") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  for (const button of [
    "暫停",
    "存檔",
    "示範園",
    "營運",
    "員工管理",
    "招募維護員 $90",
    "排班與工作區",
    "停班",
    "返回值勤",
    "圍欄巡檢",
    "圍欄 (7,5) 加入巡檢",
    "返回營運",
    "安全中心",
    "聘請保全 $90",
    "改為手動派遣",
  ])
    await tap(button);
  const start = await until((w) => !!w.watch.incident);
  assert.ok(start.guests.length && !start.open);
  assert.equal(start.watch.incident.door, 66);
  await tap("警報 · 清場 ›");
  await shot("alert");
  await tap("派遣救援");
  await tap("追蹤動物");
  await p.setViewportSize({ width: 844, height: 390 });
  const during = await until((w) => w.animals[0].p === 66);
  assert.equal(during.guests.length, 0);
  const frame = async (name) => {
    const count = await p.evaluate(() => lab.frames.length);
    await p.waitForFunction((n) => lab.frames.length > n + 2, count);
    await p.screenshot({ path: out + "/" + name + ".jpg" });
  };
  const heading = () =>
    p.evaluate(() => lab.v.motion().find((a) => a.id === 1).turn.heading);
  await frame("cross");
  const outbound = await heading();
  for (const button of ["存檔", "存入甲", "空地新園", "存檔", "載入甲"])
    await tap(button);
  assert.deepEqual(await state(), during);
  await tap("警報 · 越界 ›");
  await tap("追蹤動物");
  await until(
    (w) => w.watch.incident?.stage === "引導" && w.animals[0].p === 66,
  );
  await frame("return");
  const inbound = await heading();
  console.log("crossing headings", outbound, inbound);
  assert.ok(Math.cos(inbound - outbound) < -0.999);
  await until((w) => w.watch.incident?.stage === "返回");
  await frame("sealed");
  const done = await until((w) => !!w.watch.report);
  assert.equal(done.watch.report.cost, 110);
  assert.equal(done.watch.report.cause, "圍欄破裂");
  assert.equal(done.personnel.stock, 3);
  for (const button of [
    "營運",
    "安全中心",
    "事故調查",
    "啟用事故簿",
    "調查圍欄 $60",
  ])
    await tap(button);
  await until((w) => !!w.incidents.studies.圍欄.done);
  await tap("防水護套 $120");
  await shot("upgrade");
  await tap("返回營運");
  await tap("開園");
  const open = await until((w) => w.tickets > done.tickets);
  assert.ok(open.incidents.studies.圍欄.installed);
  assert.deepEqual(errors, []);
  console.log("PASS", done.watch.report);
} finally {
  await b.close();
}
