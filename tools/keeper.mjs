import { chromium } from "playwright";
import { tick } from "../src/world.ts";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
    ...(process.env.FILM
      ? {
          recordVideo: {
            dir: "/tmp/zoo-film",
            size: { width: 844, height: 390 },
          },
        }
      : {}),
  });
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => d.accept());
  await page.goto((process.env.URL || "http://localhost:4173") + "/?gl2&lab");
  await page.waitForFunction(() => window.lab?.frames.length > 3);
  const tap = async (name) =>
    page.getByRole("button", { name, exact: true }).tap();
  await tap("暫停");
  await tap("存檔");
  await tap("示範園");
  await tap("營運");
  await tap("指定補貨");
  const [x, y] = await page.evaluate(() => {
    const { v } = lab,
      vec = v.position(96);
    const point = vec.constructor.Project(
      vec,
      v.cam.getWorldMatrix().constructor.Identity(),
      v.scene.getTransformMatrix(),
      v.cam.viewport.toGlobal(innerWidth, innerHeight),
    );
    return [point.x, point.y];
  });
  await page.touchscreen.tap(x, y);
  const world = () => page.evaluate(() => lab.world());
  assert.equal((await world()).keeper.requested, 96);
  const follow = async () => {
    await tap("營運");
    await tap("跟拍補給員");
  };
  await follow();
  await tap("繼續");
  await page.waitForFunction(() => lab.world().time >= 32);
  await tap("暫停");
  const saved = await world();
  assert.equal(saved.keeper.job, 96);
  await tap("存檔");
  await tap("存入乙");
  await page.reload();
  await page.waitForFunction(() => window.lab?.frames.length > 3);
  await tap("暫停");
  await tap("存檔");
  await tap("載入乙");
  assert.deepEqual(await world(), saved);
  await follow();
  await tap("繼續");
  await page.waitForFunction(
    () => lab.world().keeper.path[0] === 64 && lab.world().keeper.t > 0.1,
  );
  await page.screenshot({ path: "/tmp/door.jpg" });
  // Pause through the same game control in the rendered unload frame.
  await page.waitForFunction(() => {
    if (lab.world().keeper.work < 3) return false;
    document.querySelector("#pause").click();
    return true;
  });
  const mid = await world();
  assert.ok(mid.keeper.work > 0);
  await page.screenshot({ path: "/tmp/keeper.jpg" });
  await tap("繼續");
  await page.waitForFunction(
    () =>
      lab.world().keeper.delivered === 1 &&
      lab.world().animals.some((a) => a.p === 96 && a.action === "進食"),
  );
  await tap("暫停");
  const end = await world();
  // The second animal eats at tick 183, three ticks after delivery.
  // Account for every bite and verify the complete browser state against replay.
  const replay = structuredClone(mid);
  let meals = 0,
    deliveryTick = 0;
  while (replay.time < end.time) {
    const prior = replay.keeper.delivered;
    tick(replay);
    if (replay.keeper.delivered !== prior) deliveryTick = replay.time;
    meals += replay.animals.filter(
      (a) => a.p === 96 && a.action === "進食" && a.timer === 35,
    ).length;
  }
  assert.deepEqual(end, replay);
  assert.equal(meals, 1);
  assert.ok(deliveryTick > mid.time);
  assert.equal(end.land[96].stock + meals, mid.land[96].stock + 10);
  await page.screenshot({ path: "/tmp/received.jpg" });
  const charges =
    (Math.floor(end.time / 100) - Math.floor(saved.time / 100)) *
    (20 + end.land.filter((c) => c.type !== "草地").length);
  assert.equal(end.spent - saved.spent, 35 + charges);
  assert.deepEqual(errors, []);
  console.log(
    "PASS",
    saved.time,
    mid.time,
    deliveryTick,
    meals,
    end.time,
    mid.land[96].stock,
    end.land[96].stock,
    charges,
    end.spent - saved.spent,
  );
  const video = page.video();
  await page.close();
  if (video) await video.saveAs("/tmp/keeper.webm");
} finally {
  await browser.close();
}
