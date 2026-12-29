import { fresh, edit } from "../src/world.ts";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT;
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
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  const shot = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  const state = () => p.evaluate(() => lab.world());
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  await tap("暫停");
  // Set up an unsupplied middle fish, then use the normal inspection UI.
  const w = fresh();
  for (const i of [80, 81, 82, 83, 84, 85])
    assert.equal(edit(w, i, "池塘"), "");
  for (const i of [79, 86]) assert.equal(edit(w, i, "食臺"), "");
  for (const i of [80, 82, 84]) assert.equal(edit(w, i, "錦鯉"), "");
  await p.evaluate((w) => {
    Object.assign(lab.world(), w);
    lab.v.reset();
  }, w);
  await tap("營運");
  await tap("福利巡查");
  await p.locator('[data-animal="2"]').tap();
  assert.match(await p.locator("#advice").innerText(), /單列水道/);
  await shot("before");
  await tap("建議選址");
  await shot("proposal");
  await tap("取消選址");
  assert.deepEqual(await state(), w);
  await tap("建議選址");
  await tap("建食臺 $90");
  const built = await state();
  assert.equal(built.cash, w.cash - 90);
  assert.equal(built.land[67].type, "食臺");
  assert.match(await p.locator("#advice").innerText(), /目前各項需求穩定/);
  await shot("after");
  await tap("全園");
  await tap("1×");
  await tap("2×");
  await tap("繼續");
  await p.waitForFunction(() =>
    lab.world().animals.every((a) => a.journal?.some((e) => e.kind === "進食")),
  );
  await tap("暫停");
  const done = await state();
  assert.equal(done.land[67].stock, 9);
  console.log(
    done.time,
    done.animals.map((a) => [a.p, a.health, a.journal?.[0]]),
  );
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
