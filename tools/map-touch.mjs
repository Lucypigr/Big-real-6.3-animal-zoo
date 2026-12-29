import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/map61";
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
  p.setDefaultTimeout(90000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  const state = () => p.evaluate(() => lab.world());
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  const shot = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  await tap("存檔");
  await tap("八景園");
  const before = await state();
  await tap("營運");
  await tap("即時營運圖");
  const site = (i) => p.locator('[data-site="' + i + '"]');
  const send = p.getByRole("button", { name: "補貨 $35", exact: true });
  assert.equal(await site(6).textContent(), "6");
  assert.equal(await site(51).textContent(), "1");
  assert.equal(await site(35).textContent(), "4");
  const fits = async () =>
    assert.ok(
      await p.evaluate(() => {
        const panel = document.querySelector("section").getBoundingClientRect();
        return Array.from(document.querySelectorAll("[data-site]")).every(
          (el) => {
            const rect = el.getBoundingClientRect();
            return (
              rect.top >= panel.top &&
              rect.bottom <= panel.bottom &&
              el.scrollWidth <= el.clientWidth + 1
            );
          },
        );
      }),
    );
  await fits();
  await shot("initial");
  await tap("下一站");
  assert.equal(await site(35).getAttribute("aria-pressed"), "true");
  await site(51).tap();
  assert.ok(await send.isDisabled());
  assert.deepEqual(await state(), before);
  await site(35).tap();
  await send.tap();
  assert.ok(await send.isDisabled());
  const ordered = await state();
  assert.equal(ordered.keeper.requested, 35);
  assert.equal(ordered.cash, before.cash);
  await tap("繼續");
  await p.waitForFunction(
    () => lab.world().keeper.job === 35 && lab.world().keeper.path.length > 0,
  );
  await p.waitForFunction(() =>
    document
      .querySelector("#siteMap polyline")
      .getAttribute("points")
      .includes(" "),
  );
  await shot("working");
  await p.waitForFunction(
    (n) => lab.world().keeper.delivered > n,
    before.keeper.delivered,
  );
  await tap("暫停");
  const after = await state();
  assert.equal(after.keeper.delivered, before.keeper.delivered + 1);
  assert.ok(after.land[35].stock > before.land[35].stock);
  await p.waitForFunction(
    () =>
      document.querySelector('[data-site="35"]').textContent ===
      String(lab.world().land[35].stock),
  );
  const maintenance = before.land.filter((c) => c.type !== "草地").length + 20;
  assert.equal(
    after.spent - before.spent,
    35 +
      maintenance *
        (Math.floor(after.time / 100) - Math.floor(before.time / 100)),
  );
  await shot("done");
  await p.setViewportSize({ width: 844, height: 390 });
  await fits();
  await shot("wide");
  await site(6).tap();
  await tap("看現場");
  assert.ok(await p.locator("section").isHidden());
  assert.ok(
    await p.evaluate(
      () => lab.v.cam.target.subtract(lab.v.position(6)).length() < 0.01,
    ),
  );
  await shot("visit");
  assert.deepEqual(errors, []);
  console.log(
    before.keeper.delivered,
    after.keeper.delivered,
    after.land[35].stock,
  );
} finally {
  await b.close();
}
