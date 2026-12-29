import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/forkshots";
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
  const { fresh, edit, toolCost } = await import("../src/world.ts");
  const w = fresh();
  for (const pos of [34, 48, 49, 50]) assert.equal(edit(w, pos, "池塘"), "");
  assert.equal(edit(w, 35, "食臺"), "");
  for (const pos of [34, 48, 49]) assert.equal(edit(w, pos, "錦鯉"), "");
  const fish = w.animals[1].id;
  await p.addInitScript(
    (world) =>
      localStorage.setItem(
        "biosphere.1.自動",
        JSON.stringify({ world, date: "2026-12-30" }),
      ),
    w,
  );
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  await tap("營運");
  await tap("福利巡查");
  await p.locator('[data-animal="' + fish + '"]').tap();
  assert.match(await p.locator("#advice").innerText(), /岔池只剩一格/);
  await tap("建議選址");
  const before = await state();
  const cost = toolCost("食臺");
  await shot("plan");
  await tap("建食臺 $" + cost);
  assert.equal((await state()).cash, before.cash - cost);
  assert.doesNotMatch(await p.locator("#advice").innerText(), /岔池只剩一格/);
  await shot("fixed");
  await tap("繼續");
  await p.waitForFunction(() =>
    lab.world().animals[1].journal.some((e) => e.kind === "進食"),
  );
  await tap("暫停");
  await shot("meal");
  const after = await state();
  assert.equal(after.animals[1].health, 100);
  console.log(
    after.time,
    after.animals[1].journal.filter((e) => e.kind === "進食"),
    after.land[47].stock,
  );
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
