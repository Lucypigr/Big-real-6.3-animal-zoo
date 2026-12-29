import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/sluice-touch";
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
  await tap("錦鯉池");
  await tap("營運");
  await tap("安全中心");
  await tap("聘請保全 $90");
  await tap("水閘救援站");
  await tap("試算 J6 · $155");
  await shot("quote");
  await tap("興建水閘 $155");
  const built = await state();
  assert.equal(built.cash, 2395);
  assert.equal(built.watch.sluice.door, 84);
  const panel = async () =>
    p.evaluate(() =>
      lab.v.scene.meshes
        .filter((m) => m.name === "sluice screen")
        .map((m) => m.position.y),
    );
  await shot("built");
  assert.deepEqual(await panel(), [0]);
  await tap("建造");
  await tap("撤銷");
  assert.ok(!(await state()).watch.sluice);
  await tap("建造");
  await tap("重做");
  assert.deepEqual(await state(), built);
  await tap("營運");
  await tap("安全中心");
  await tap("改為手動派遣");
  await advance(400);
  const before = await state();
  assert.ok(before.guests.length);
  assert.ok(before.watch.rounds);
  await tap("封園演練");
  await tap("確認演練");
  await shot("alert");
  assert.equal((await state()).watch.incident.responding, false);
  await tap("派遣救援");
  await tap("追蹤動物");
  await advance(160);
  const rescue = await state();
  assert.equal(rescue.watch.incident.stage, "越界");
  assert.equal(rescue.guests.length, 0);
  const id = rescue.watch.incident.id;
  assert.equal(rescue.animals.find((a) => a.id === id).p, 84);
  const submerged = async (direction) => {
    await p.waitForFunction(
      (id) =>
        lab.v.scene.transformNodes.some(
          (n) =>
            n.name === "actor" &&
            n.metadata?.id === id &&
            n.position.y < 0 &&
            n.getChildMeshes().some((m) => m.skeleton),
        ),
      id,
    );
    assert.deepEqual(await panel(), [1.31]);
    const xyz = await p.evaluate(
      (id) =>
        lab.v.scene.transformNodes
          .find((n) => n.name === "actor" && n.metadata?.id === id)
          .position.asArray(),
      id,
    );
    const yaw = await p.evaluate(
      (id) =>
        lab.v.scene.transformNodes.find(
          (n) => n.name === "actor" && n.metadata?.id === id,
        ).rotation.y,
      id,
    );
    console.log(xyz, yaw);
    assert.ok(Math.cos(yaw) * direction < -0.99);
    assert.ok(Math.abs(xyz[0] - 6) < 0.2 && Math.abs(xyz[2] + 6) < 0.2);
  };
  await submerged(1);
  await shot("swim");
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), rescue);
  await tap("演練 · 越界 ›");
  await tap("追蹤動物");
  await advance(127);
  assert.equal((await state()).watch.incident.stage, "引導");
  await submerged(-1);
  await shot("return");
  await advance(200);
  assert.deepEqual(await panel(), [0]);
  const done = await state();
  assert.equal(done.watch.report.cost, 110);
  assert.equal(done.watch.report.count, before.guests.length);
  assert.equal(done.open, false);
  await p.setViewportSize({ width: 844, height: 390 });
  await tap("營運");
  await tap("安全中心");
  await shot("report");
  await tap("返回營運");
  await tap("開園");
  await advance(200);
  assert.ok((await state()).tickets > before.tickets);
  assert.deepEqual(errors, []);
  console.log("PASS", done.watch.report);
} finally {
  await b.close();
}
