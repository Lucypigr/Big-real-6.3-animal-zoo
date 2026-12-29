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
  await tap("營運");
  assert.ok(await p.getByRole("button", { name: "自然導覽" }).isDisabled());
  await tap("存檔");
  await tap("八景園");
  const saved = await state();
  await tap("營運");
  await tap("自然導覽");
  const sample = async (name, start, file) => {
    await p.waitForFunction(
      ([title, start]) =>
        document.querySelector("#chapter strong").textContent === title &&
        Number(
          document.querySelector("#timeline").style.transform.slice(7, -1),
        ) >= start,
      [name, start],
    );
    const info = await p.evaluate(() => [
      lab.v.cam.radius,
      lab.v.cam.alpha,
      lab.v.cam.fov,
      document.querySelector("#chapter").innerText,
    ]);
    console.log(name, start, info);
    await p.screenshot({ path: "/tmp/" + file + ".jpg", quality: 92 });
    return info;
  };
  await sample("霧溪谷", 0.26, "tour-park");
  const wide = await sample("錦鯉", 0.3, "tour-school");
  const close = await sample("錦鯉", 0.68, "tour-eye");
  assert.ok(close[0] < wide[0] && close[1] !== wide[1]);
  await tap("下一景");
  await sample("黑鳶", 0.32, "tour-flight");
  await tap("下一景");
  await sample("異齒龍", 0.34, "tour-sail");
  await p.setViewportSize({ width: 390, height: 844 });
  await tap("下一景");
  await sample("灣鱷", 0.35, "tour-bank");
  for (let i = 0; i < 4; i++) await tap("下一景");
  await tap("再看一次");
  assert.equal(await p.locator("#chapter strong").textContent(), "霧溪谷");
  assert.deepEqual(await state(), saved);
  await tap("繼續園區");
  await p.waitForFunction((time) => lab.world().time > time, saved.time);
  await tap("暫停園區");
  await tap("結束導覽");
  assert.ok(await p.locator("#documentary").isHidden());
  const a = await p.evaluate(() => lab.v.cam.alpha);
  const c = await p.context().newCDPSession(p);
  for (const [type, x] of [
    ["touchStart", 70],
    ["touchMove", 140],
    ["touchMove", 190],
    ["touchEnd", 0],
  ])
    await c.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: x ? [{ x, y: 320 }] : [],
    });
  await p.waitForFunction((a) => Math.abs(lab.v.cam.alpha - a) > 0.01, a);
  await p.emulateMedia({ reducedMotion: "reduce" });
  await tap("營運");
  await tap("自然導覽");
  await tap("下一景");
  await p.waitForFunction(
    () =>
      Number(document.querySelector("#timeline").style.transform.slice(7, -1)) >
      0.1,
  );
  const still = await p.evaluate(() => [lab.v.cam.alpha, lab.v.cam.fov]);
  await p.waitForFunction(
    () =>
      Number(document.querySelector("#timeline").style.transform.slice(7, -1)) >
      0.35,
  );
  assert.deepEqual(
    await p.evaluate(() => [lab.v.cam.alpha, lab.v.cam.fov]),
    still,
  );
  await p.keyboard.press("Escape");
  assert.ok(await p.locator("#documentary").isHidden());
  assert.deepEqual(errors, []);
  console.log("tour OK");
} finally {
  await b.close();
}
