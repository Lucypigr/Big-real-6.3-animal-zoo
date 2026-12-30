import { chromium } from "playwright";
import { tick, catalog } from "../src/world.ts";
import { flightSegment } from "../src/flight.ts";
import { begin } from "../src/family.ts";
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
    isMobile: true,
    hasTouch: true,
  });
  const errors = [],
    rows = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(90000);
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  await tap("暫停");
  for (const species of Object.keys(catalog)
    .filter((s) => catalog[s].domain === "飛行")
    .reverse()) {
    await tap("存檔");
    await tap(species + "園");
    const w = await p.evaluate(() => lab.world());
    while (w.time < 300) tick(w);
    assert.equal(begin(w, 1, 2), "");
    while (!w.animals[0].brood.laid && w.time < 6300) tick(w);
    assert.ok(w.animals[0].brood.laid);
    await p.evaluate((w) => Object.assign(lab.world(), w), w);
    await tap("營運");
    await tap("動物清單");
    await tap(species + " 1");
    await tap("雙隻同框");
    for (const [width, height, flight] of [
      [844, 390],
      [390, 844],
      ...(process.env.FLIGHT ? [[844, 390, true]] : []),
    ]) {
      if (flight) {
        const until = w.time + 2000;
        while (
          !w.animals.some(
            (a) => a.id <= 2 && flightSegment(w, a) && a.t > 0.4 && a.t < 0.6,
          ) &&
          w.time < until
        )
          tick(w);
        assert.ok(w.time < until);
        await p.evaluate((w) => Object.assign(lab.world(), w), w);
      }
      await p.setViewportSize({ width, height });
      await p.evaluate(() => (window.waitFrame = lab.frames.length + 4));
      await p.waitForFunction(
        (flight) =>
          lab.frames.length >= window.waitFrame &&
          lab.v.scene.isReady() &&
          lab.v.scene.transformNodes.filter(
            (m) =>
              m.name === "actor" &&
              [1, 2].includes(m.metadata?.id) &&
              (flight || m.metadata.lod === ""),
          ).length === 2,
        flight,
      );
      const boxes = await p.evaluate(() => {
        const { scene, cam } = lab.v,
          V = cam.position.constructor,
          vp = cam.viewport.toGlobal(innerWidth, innerHeight);
        return [1, 2].map((id) => {
          const actor = scene.transformNodes.find(
            (m) => m.name === "actor" && m.metadata?.id === id,
          );
          let left = Infinity,
            right = -Infinity,
            top = Infinity,
            bottom = -Infinity;
          for (const m of actor
            .getChildMeshes()
            .filter((m) => m.skeleton && m.isEnabled() && m.isVisible)) {
            const v = m.getPositionData(true, true);
            for (let i = 0; i < v.length; i += 3) {
              const { x, y } = V.Project(
                V.FromArray(v, i),
                m.getWorldMatrix(),
                scene.getTransformMatrix(),
                vp,
              );
              left = Math.min(left, x);
              right = Math.max(right, x);
              top = Math.min(top, y);
              bottom = Math.max(bottom, y);
            }
          }
          return [left, top, right, bottom].map(Math.round);
        });
      });
      const overlaps = await p.evaluate((boxes) => {
        const hits = [];
        for (const elm of document.querySelectorAll(
          "header,aside,footer,output",
        )) {
          const rect = elm.getBoundingClientRect();
          if (
            rect.width &&
            rect.height &&
            boxes.some(
              ([l, t, r, b]) =>
                l < rect.right &&
                r > rect.left &&
                t < rect.bottom &&
                b > rect.top,
            )
          )
            hits.push(elm.tagName);
        }
        return hits;
      }, boxes);
      const row = { species, time: w.time, width, flight, boxes, overlaps };
      console.log(row);
      rows.push(row);
      await p.screenshot({
        path: out + "/" + species + width + (flight ? "-flight" : "") + ".jpg",
        quality: 92,
      });
      fs.writeFileSync(
        out + "/boxes.json",
        JSON.stringify(rows, null, 2) + "\n",
      );
      for (const [l, t, r, d] of boxes)
        assert.ok(l > 0 && t > 0 && r < width && d < height && r > l && d > t);
    }
    await p.setViewportSize({ width: 844, height: 390 });
    await tap("全園");
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(
    rows.filter((r) => r.overlaps.length),
    [],
  );
} finally {
  await b.close();
}
