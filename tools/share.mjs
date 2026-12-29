import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { demo, tick } from "../src/world.ts";
import { begin } from "../src/family.ts";
const out = process.env.OUT || "/tmp/share82";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(60000);
  await page.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await page.waitForFunction(() => window.lab?.frames.length > 3);
  const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
  page.on("dialog", (d) => d.accept());
  await tap("暫停");
  const species = "白腹海鵰",
    w = demo(species);
  w.seed = 2917;
  assert.equal(begin(w, 1, 2), "");
  let before, entry;
  while (w.time < 4500) {
    const young = w.animals[2];
    if (young && w.land[young.p].share?.child === young.id)
      before = structuredClone(w);
    tick(w);
    entry = w.animals[2]?.journal?.find(
      (e) => e.at === w.time && e.kind === "取用留食",
    );
    if (entry) break;
  }
  assert.ok(entry && before && before.time === w.time - 1);
  const child = w.animals[2];
  const load = async (state) =>
    page.evaluate((state) => {
      Object.assign(lab.world(), state);
      lab.v.reset();
    }, state);
  const family = async () => {
    await tap("營運");
    await tap("繁育與家譜");
    await page
      .getByRole("button", {
        name: new RegExp("^" + species + " " + child.id + " ·"),
      })
      .tap();
  };
  await load(before);
  await family();
  assert.match(await page.locator("#family").innerText(), /留魚/);
  assert.equal(await page.locator("section .deck[hidden]:visible").count(), 0);
  await page.screenshot({ path: out + "/pending.jpg" });
  await tap("追蹤個體");
  await load(w);
  await family();
  const last = page.getByRole("button", { name: /近期分食/ });
  const label = "取用親鳥 " + entry.value + " 的留食";
  assert.ok((await last.innerText()).includes(label));
  await last.scrollIntoViewIfNeeded();
  await page.screenshot({ path: out + "/family.jpg" });
  await last.tap();
  assert.equal(await page.evaluate(() => lab.v.companion), entry.value);
  await tap("全園");
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await page.evaluate(() => lab.world()), w);
  await tap("營運");
  await tap("動物清單");
  await tap(species + " " + child.id);
  await tap("活動紀錄");
  assert.ok((await page.locator("#journal").innerText()).includes(label));
  await page.screenshot({ path: out + "/journal.jpg" });
  await page.setViewportSize({ width: 844, height: 390 });
  const sequence = [before, structuredClone(w)];
  for (let i = 1; i <= 34; i++) {
    tick(w);
    if ([10, 14, 16, 17, 18, 20, 23, 26, 30, 34].includes(i))
      sequence.push(structuredClone(w));
  }
  const frames = await page.evaluate(
    async ({ sequence, id }) => {
      const { v } = lab;
      v.engine.stopRenderLoop();
      Object.assign(lab.world(), sequence[0]);
      v.reset();
      v.focus(id);
      const draw = () => {
        v.engine.beginFrame();
        v.draw(0, 0);
        v.engine.endFrame();
      };
      const actor = () =>
        v.scene.transformNodes.find(
          (n) => n.name === "actor" && n.metadata.id === id,
        );
      for (let i = 0; i < 120; i++) {
        draw();
        if (v.scene.isReady() && actor()?.metadata.lod === "") break;
        await new Promise((r) => setTimeout(r, 60));
      }
      if (!v.scene.isReady() || actor()?.metadata.lod !== "")
        throw Error("not ready");
      return sequence.map((w) => {
        Object.assign(lab.world(), w);
        draw();
        const held = v.scene.meshes.some(
          (m) => m.name === "family portion" && m.isEnabled(),
        );
        const fish = v.scene.meshes.find(
          (m) => m.name === "bite" && m.metadata?.recipient === id,
        );
        return {
          held,
          bite: !!fish?.isEnabled(),
          jpg: v.engine
            .getRenderingCanvas()
            .toDataURL("image/jpeg", 0.95)
            .split(",")[1],
        };
      });
    },
    { sequence, id: child.id },
  );
  assert.equal(frames[0].held, true);
  assert.ok(frames.slice(1).every((f) => !f.held));
  assert.ok(frames[4].bite && !frames.at(-1).bite);
  frames.forEach((f, i) =>
    fs.writeFileSync(out + "/share" + i + ".jpg", Buffer.from(f.jpg, "base64")),
  );
  assert.deepEqual(errors, []);
  console.log(
    "pending, claim, family, save/reload, journal, bite",
    entry,
    frames.length,
  );
} finally {
  await b.close();
}
