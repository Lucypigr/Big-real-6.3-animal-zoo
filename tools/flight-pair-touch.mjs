import fs from "node:fs";
import { tick } from "../src/world.ts";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  p.setDefaultTimeout(90000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  const button = (name) => p.getByRole("button", { name, exact: true });
  const tap = async (name) => {
    console.log(name);
    await button(name).tap();
  };
  const state = () => p.evaluate(() => lab.world());
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  await tap("暫停");
  const species = process.env.SPECIES || "哈斯特鷹";
  const sync = async (w) => {
    await p.evaluate((w) => {
      Object.assign(lab.world(), w);
      window.nextFrame = lab.frames.length + 2;
    }, w);
    await p.waitForFunction(() => lab.frames.length >= window.nextFrame);
  };
  const shot = (name) =>
    p.screenshot({
      path: (process.env.OUT || "/tmp") + "/" + species + name + ".jpg",
    });
  await tap("存檔");
  await tap(species + "園");
  const w = await state();
  while (w.time < 300) tick(w);
  await sync(w);
  await tap("營運");
  await tap("繁育與家譜");
  await tap(species + " 1 · 雌 · 成年");
  await tap("與 雄 2 試算至成年");
  await p.getByText(/已模擬至成年/).waitFor();
  assert.deepEqual(await state(), w);
  console.log(await p.locator("section").innerText());
  await shot("試算");
  if (process.env.COMPARE) {
    assert.match(await p.locator("section").innerText(), /回補前飢餓 90/);
    await tap("比較增設食臺");

    await p
      .getByText(/維持原配置配對|試算失敗|無法啟動試算/)
      .first()
      .waitFor({ timeout: 30000 });
    console.log(await p.locator("section").innerText());
    await button("建 H10 食臺 $90").waitFor({ timeout: 5000 });
    assert.match(await p.locator("section").innerText(), /99.9 → 100.0/);
    assert.deepEqual(await state(), w);
    await shot("改善");
    await tap("建 H10 食臺 $90");
    const draft = await state();
    assert.equal(draft.cash, w.cash - 90);
    assert.equal(draft.land[142].type, "食臺");
    assert.ok(!draft.animals[0].brood);
    await tap("與 雄 2 試算至成年");
    await p.getByText(/已模擬至成年/).waitFor();
    assert.match(await p.locator("section").innerText(), /最低健康 100.0/);
  }
  await tap("確認配對");
  const live = await state();
  assert.equal(live.animals[0].brood.sire, 2);
  await tap("追蹤個體");
  while (!live.animals[0].brood.laid && live.time < 6300) tick(live);
  assert.equal(live.animals[0].brood.laid, live.time);
  await sync(live);
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), live);
  await p.setViewportSize({ width: 844, height: 390 });
  await tap("營運");
  await tap("動物清單");
  await tap(species + " 1");
  await tap("雙隻同框");
  await p.waitForFunction(() =>
    document.querySelector("output").innerText.includes("＋"),
  );
  await p.waitForFunction(
    () =>
      lab.v.scene.isReady() &&
      lab.v.scene.transformNodes.filter(
        (m) =>
          m.name === "actor" &&
          [1, 2].includes(m.metadata?.id) &&
          m.metadata.lod === "",
      ).length === 2,
  );
  await shot("會合");
  if (process.env.WALK) {
    assert.equal(live.time, 2004);
    await p.evaluate(() => lab.v.engine.stopRenderLoop());
    const samples = [];
    for (let i = 0; i < 12; i++) {
      const sample = await p.evaluate((w) => {
        Object.assign(lab.world(), w);
        const { v } = lab;
        v.engine.beginFrame();
        v.draw(1, 0);
        v.engine.endFrame();
        const actor = v.scene.transformNodes.find(
          (m) => m.name === "actor" && m.metadata?.id === 1,
        );
        const rig = actor.getChildMeshes().find((m) => m.skeleton).skeleton;
        const joint = (name) =>
          rig.bones.find((b) => b.name === name).getTransformNode()
            .absolutePosition;
        return {
          time: w.time,
          y: actor.position.y,
          span: joint("wing_tip_L").subtract(joint("wing_tip_R")).length(),
          feet: ["L", "R"].map((side) => joint("Foot_" + side).y),
          jpg: v.engine
            .getRenderingCanvas()
            .toDataURL("image/jpeg", 0.9)
            .split(",")[1],
        };
      }, live);
      const { jpg, ...row } = sample;
      fs.writeFileSync(
        process.env.WALK + "/" + i + ".jpg",
        Buffer.from(jpg, "base64"),
      );
      samples.push(row);
      tick(live);
    }
    fs.writeFileSync(
      process.env.WALK + "/walk.json",
      JSON.stringify(samples, null, 2),
    );
    assert.ok(samples.every((r) => Math.abs(r.y) < 0.01));
    assert.ok(samples.some((r) => Math.abs(r.feet[0] - r.feet[1]) > 0.02));
  }
  assert.deepEqual(errors, []);
  console.log("PASS", species, live.time);
} finally {
  await browser.close();
}
