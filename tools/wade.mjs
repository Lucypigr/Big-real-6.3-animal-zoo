import { chromium } from "playwright";
import { fresh, hire, tick } from "../src/world.ts";
import { phases, expand } from "../src/blueprint.ts";
import estates from "../src/estate.json" with { type: "json" };
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT;
fs.mkdirSync(out, { recursive: true });
let w = fresh();
for (const phase of phases) {
  while (w.cash < phase.cost + 400 && w.time < 24000) tick(w);
  w = expand(w, phase.index).world;
  if (!phase.index) {
    hire(w, true);
    w.open = true;
  }
  w.pricing.fee = [35, 35, 45, 45][phase.index];
}
const base = estates[0].time;
while (w.time < base - 25) tick(w);
const frames = [];
for (let i = -25; i <= 120; i++) {
  if (!i) assert.deepEqual(w, estates[0]);
  if (i % 5 === 0) frames.push(structuredClone(w));
  tick(w);
}
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 640, height: 360 },
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(90000);
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await p.tap("#pause");
  await p.evaluate((w) => {
    const v = lab.v;
    v.engine.stopRenderLoop();
    v.quality(1);
    Object.assign(lab.world(), w);
    v.reset();
    v.focus(w.animals.at(-1).id);
    Object.assign(v.cam, { alpha: -2.17, beta: 1.04 });
  }, frames[0]);
  const rows = [];
  for (const frame of frames) {
    if (process.env.PROBE && frame.time !== base + 65) continue;
    const { shot, record } = await p.evaluate(async (w) => {
      const v = lab.v;
      Object.assign(lab.world(), w);
      const a = w.animals.at(-1),
        actor = () =>
          v.scene.transformNodes.find(
            (m) => m.name === "actor" && m.metadata.id === a.id,
          );
      const draw = () => {
        v.engine.beginFrame();
        v.draw(0, 0);
        v.engine.endFrame();
      };
      for (let j = 0; j < 80; j++) {
        draw();
        if (actor()?.metadata.lod === "" && v.scene.isReady()) break;
        await new Promise((r) => setTimeout(r, 60));
      }
      if (actor()?.metadata.lod !== "" || !v.scene.isReady())
        throw Error("rig not ready");
      if (JSON.stringify(lab.world()) !== JSON.stringify(w))
        throw Error("render changed sim");
      const waves = v.scene.meshes.filter(
        (m) => m.name === "bow wave" && m.isEnabled(),
      );
      let contrast;
      if (
        waves.length &&
        a.p === 176 &&
        a.action === "覓食" &&
        a.t > 0.58 &&
        a.t < 0.66
      ) {
        const canvas = v.engine.getRenderingCanvas(),
          gl = canvas.getContext("webgl2");
        const read = () => {
          const px = new Uint8Array(canvas.width * canvas.height * 4);
          draw();
          gl.readPixels(
            0,
            0,
            canvas.width,
            canvas.height,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            px,
          );
          return px;
        };
        const before = read();
        const m = waves[0];
        m.isVisible = false;
        const off = read();
        m.isVisible = true;
        const after = read();
        let count = 0,
          repeat = 0,
          peak = 0;
        for (let i = 0; i < off.length; i += 4) {
          const delta = Math.abs(before[i] - off[i]);
          if (delta > 20) count++;
          peak = Math.max(peak, delta);
          if (Math.abs(before[i] - after[i]) > 20) repeat++;
        }
        contrast = {
          count,
          repeat,
          peak,
          active: v.scene.getActiveMeshes().indexOf(m) !== -1,
        };
      }
      return {
        shot: v.engine
          .getRenderingCanvas()
          .toDataURL("image/jpeg", 0.93)
          .split(",")[1],
        record: {
          time: w.time,
          action: a.action,
          cell: a.p,
          t: a.t,
          height: actor().position.y,
          waves: waves.length,
          contrast,
        },
      };
    }, frame);
    rows.push(record);
    fs.writeFileSync(
      out + "/" + String(frame.time) + ".jpg",
      Buffer.from(shot, "base64"),
    );
  }
  console.table(rows);
  fs.writeFileSync(out + "/wade.json", JSON.stringify(rows, null, 2));
  const contrast = rows.find((r) => r.contrast)?.contrast;
  console.log({ contrast });
  assert.ok(contrast?.active && contrast.count > contrast.repeat + 30);
  if (!process.env.PROBE) {
    assert.ok(rows.every((r) => r.waves <= 1));
    assert.ok(rows.some((r) => r.cell === 191 && r.waves === 1));
    assert.ok(
      rows.some((r) => r.cell === 176 && r.action === "覓食" && r.waves === 1),
    );
    assert.ok(
      rows.some(
        (r) => r.cell === 175 && r.t > 0.5 && r.height < -0.08 && r.waves === 1,
      ),
    );
    assert.ok(rows.some((r) => r.cell === 174 && r.action === "進食"));
    assert.ok(
      rows
        .filter((r) => ["飲水", "進食"].includes(r.action))
        .every((r) => r.waves === 0),
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
