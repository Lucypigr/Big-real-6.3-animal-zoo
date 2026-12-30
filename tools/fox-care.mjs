import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/fox-care";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 760, height: 450 },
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
  await p.goto((process.env.URL || "http://localhost:4287") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  await p.evaluate(() => {
    lab.v.engine.stopRenderLoop();
    lab.v.quality(1);
  });
  for (const [species, asset] of [
    ["赤狐", "red"],
    ["北極狐", "arctic"],
  ]) {
    await tap("存檔");
    await tap(species + "園");
    await tap("營運");
    await tap("繁育與家譜");
    await tap("啟用母乳照護");
    await tap(species + " 1 · 雌 · 成年");
    await tap("與 雄 2 配對");
    await tap("追蹤個體");
    const w = await state(),
      frames = [];
    let start;
    for (let i = 0; i < 4000; i++) {
      tick(w);
      if (!start && w.animals[2]?.journal?.at(-1)?.kind === "接受哺乳")
        start = w.time;
      if (!start && frames.length >= 9) frames.shift();
      frames.push(structuredClone(w));
      if (start && w.time >= start + 28) break;
    }
    assert.ok(start);
    const result = await p.evaluate(async (frames) => {
      const v = lab.v,
        id = frames[0].animals[2].id;
      const actor = (n) =>
        v.scene.transformNodes.find(
          (m) => m.name === "actor" && m.metadata?.id === n,
        );
      const draw = () => {
        v.engine.beginFrame();
        v.draw(0, 0);
        v.engine.endFrame();
      };
      Object.assign(lab.world(), frames[0]);
      v.focus(id, 1);
      for (let i = 0; i < 140; i++) {
        draw();
        if (actor(id) && actor(1) && v.scene.isReady()) break;
        await new Promise((r) => setTimeout(r, 70));
      }
      v.focus(id, 1);
      const images = [];
      for (const i of [0, 5, 9, 13, 19, 28, 37]) {
        Object.assign(lab.world(), frames[i]);
        if (i === 9) v.focus(id, 1);
        draw();
        const a = actor(1),
          b = actor(id);
        images.push({
          d: Math.hypot(
            a.position.x - b.position.x,
            a.position.z - b.position.z,
          ),
          jpg: v.engine
            .getRenderingCanvas()
            .toDataURL("image/jpeg", 0.94)
            .split(",")[1],
        });
      }
      return images;
    }, frames);
    result.forEach(({ jpg }, i) =>
      fs.writeFileSync(
        out + "/" + asset + i + ".jpg",
        Buffer.from(jpg, "base64"),
      ),
    );
    console.log(
      species,
      start,
      result.map((f) => f.d),
    );
    assert.ok(result[2].d < 0.5 && result[0].d > 2.9 && result.at(-1).d > 2.9);
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
