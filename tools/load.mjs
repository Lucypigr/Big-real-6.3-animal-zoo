// Synthetic load in a disposable browser context only. The demo cannot
// organically admit this many visitors with its single small viewing deck.
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  for (const [animals, guests] of [
    [8, 40],
    [24, 150],
  ]) {
    const page = await browser.newPage({
      viewport: { width: 800, height: 500 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(90000);
    await page.goto((process.env.URL || "http://localhost:4173") + "/?lab&gl2");
    await page.waitForFunction(() => window.lab?.world().guests.length > 0);
    await page.evaluate(
      ({ animals, guests }) => {
        const w = lab.world();
        w.open = false;
        const spots = w.land
          .map((l, p) => p)
          .filter(
            (p) =>
              p % 15 >= 4 &&
              p % 15 <= 10 &&
              p >= 75 &&
              p < 165 &&
              w.land[p].type === "草地" &&
              !w.animals.some((a) => a.p === p || a.path.includes(p)),
          );
        while (w.animals.length < animals)
          w.animals.push({
            ...structuredClone(w.animals[0]),
            p: spots.pop(),
            path: [],
            t: 0,
            id: w.next++,
            timer: 0,
          });
        while (w.guests.length < guests) {
          const k = w.guests.length % 3;
          w.guests.push({
            ...structuredClone(w.guests[0]),
            p: [7, 22, 37][k],
            path: [22, 37, 52].slice(k),
            goal: 52,
            phase: 0,
            t: (w.guests.length % 10) / 10,
            id: w.next++,
            wait: 0,
          });
        }
        lab.frames.length = 0;
      },
      { animals, guests },
    );
    await page.waitForFunction(() => lab.frames.length >= 5);
    const first = await page.evaluate(() => {
      lab.frames.length = 0;
      return [lab.world().time, lab.v.engine._drawCalls.current];
    });
    await page.waitForTimeout(15000);
    const report = await page.evaluate(([tick, calls]) => {
      const f = lab.frames.slice().sort((a, b) => a - b);
      return {
        n: f.length,
        fps: (1e3 * f.length) / f.reduce((a, b) => a + b, 0),
        p95: f[Math.floor(0.95 * f.length)],
        ticks: lab.world().time - tick,
        remaining: lab.world().guests.length,
        tri: lab.v.scene.getActiveIndices() / 3,
        meanDraws: (lab.v.engine._drawCalls.current - calls) / f.length,
        heap: performance.memory?.usedJSHeapSize,
      };
    }, first);
    console.log(JSON.stringify({ animals, guests, report, errors }));
    await page.screenshot({ path: "/tmp/load-" + animals + ".jpg" });
    assert.deepEqual(errors, []);
    assert.ok(report.ticks > 0);
    await page.close();
  }
} finally {
  await browser.close();
}
