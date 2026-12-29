// Render every authoritative 100 ms step. This is a replay, never an FPS benchmark.
import { tick } from "../src/world.ts";
import { chromium } from "playwright";
import { mkdtempSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
const bridge = process.argv.includes("--bridge");
const duration = bridge ? 90 : 220;
const dir = mkdtempSync(join(tmpdir(), "canopy-film-"));
console.log(dir);
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 576, height: 324 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(120000);
  const tap = (name) => p.getByRole("button", { name, exact: typeof name === 'string' }).tap();
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  await tap("暫停");
  await p.evaluate(() => {
    lab.v.engine.stopRenderLoop();
    lab.v.quality(1);
  });
  await tap("存檔");
  if (bridge) {
    await tap("空地新園");
    await tap("建造");
    await tap("樹冠猴園");
    await tap(/^臺灣獼猴 ·/);
    await tap("營運");
    await tap("開園");
  } else {
    await tap("臺灣獼猴園");
    await tap("追蹤");
  }
  const w = await p.evaluate(() => lab.world());
  const a = w.animals[bridge ? 1 : 0];
  while (!(bridge ? a.climb?.cross : a.climb) && w.time < 1500) tick(w);
  assert.ok(bridge ? a.climb?.cross : a.climb);
  const start = w.time;
  for (let i = 0; i <= duration; i++) {
    const frame = await p.evaluate(
      async ({ w, id, i, bridge }) => {
        Object.assign(lab.world(), w);
        const v = lab.v;
        function draw() {
          v.engine.beginFrame();
          v.draw(0, 0);
          v.engine.endFrame();
        }
        function actor() {
          return v.scene.transformNodes.find(
            (n) => n.name === "actor" && n.metadata?.id === id,
          );
        }
        if (!i) {
          v.focus(id);
          for (let j = 0; j < 120; j++) {
            draw();
            if (actor()?.metadata.lod === "" && v.scene.isReady()) break;
            await new Promise((r) => setTimeout(r, 60));
          }
        }
        v.cam.alpha = bridge ? 3.25 : 1.5;
        v.cam.beta = bridge ? 1.05 : 1.38;
        v.cam.radius = bridge ? 3 : 2.25;
        draw();
        const root = actor();
        if (
          root?.metadata.lod !== "" ||
          !root.getChildMeshes().some((m) => m.skeleton)
        )
          throw Error("缺少近階骨架");
        return [
          root.position.y,
          v.engine
            .getRenderingCanvas()
            .toDataURL("image/jpeg", 0.91)
            .split(",")[1],
        ];
      },
      { w, id: a.id, i, bridge },
    );
    if (i % 20 === 0) console.log(i, a.action, frame[0].toFixed(2));
    writeFileSync(
      join(dir, String(i).padStart(3, "0") + ".jpg"),
      Buffer.from(frame[1], "base64"),
    );
    if (i < duration) tick(w);
  }
  if (bridge) {
    assert.equal(a.p, 156);
    assert.equal(w.time, start + duration);
  } else assert.equal(a.landed, start + duration);
  assert.deepEqual(errors, []);
  execFileSync("ffmpeg", [
    "-loglevel",
    "error",
    "-y",
    "-framerate",
    "10",
    "-i",
    join(dir, "%03d.jpg"),
    "-threads",
    "2",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    "-crf",
    "18",
    bridge ? "docs/crossing-0222.mp4" : "docs/climb-0221.mp4",
  ]);
} finally {
  await browser.close();
}
