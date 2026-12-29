// Full WebGL2 passes at identical paused simulation times. Not hardware FPS.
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
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(90000);
  await p.goto(
    (process.env.URL || "http://localhost:4173") + "/?lab&gl2&fullrender",
  );
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  for (const button of ["暫停", "存檔", "八景園", "全園"]) await tap(button);
  const sample = async (name) => {
    await p.waitForFunction(() => lab.v.scene.isReady());
    const info = await p.evaluate(async (name) => {
      const { scene, engine } = lab.v;
      const t = scene.getTextureByName("ground occlusion");
      const pixels = t.getContext().getImageData(0, 0, 512, 512).data;
      let sum = 0;
      for (let i = 0; i < pixels.length; i += 4) sum += pixels[i];
      lab.frames.length = 0;
      const n = name === "day" ? 16 : 3;
      while (lab.frames.length < n) await new Promise(requestAnimationFrame);
      const times = lab.frames.slice(3, n).sort((a, b) => a - b);
      return {
        name,
        sum,
        quality: lab.v.setting,
        heap: performance.memory?.usedJSHeapSize,
        load: performance.getEntriesByType("navigation")[0].loadEventEnd,
        fps: times.length
          ? (1000 * times.length) / times.reduce((a, b) => a + b)
          : undefined,
        p95: times.at(-1),
        times,
      };
    }, name);
    await p.screenshot({ path: out + "/" + name + ".jpg", quality: 94 });
    console.log(JSON.stringify(info));
    return info.sum;
  };
  const day = await sample("day");
  await tap("暮色");
  const dusk = await sample("dusk");
  if (!process.env.BASE) {
    assert.notEqual(day, dusk);
    const rain = async () => {
      for (const label of ["營運", "陣雨", "營運"]) await tap(label);
    };
    await rain();
    const wet = await sample("wet");
    assert.ok(wet > day && wet > dusk);
    await rain();
    await tap("暮色");
    await p.evaluate(() => lab.v.quality(1));
    assert.equal(await sample("high"), wet);
    await p.evaluate(() => lab.v.quality(3));
    assert.equal(await sample("low"), day);
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
