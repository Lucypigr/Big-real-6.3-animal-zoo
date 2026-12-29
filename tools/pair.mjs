import { chromium } from "playwright";
import { demo, tick } from "../src/world.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT;
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const landscape = { width: 844, height: 390 },
    portrait = { width: 390, height: 844 };
  const page = await b.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: landscape,
  });
  const errors = [],
    records = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(60000);
  await page.goto(process.env.URL + "/?lab&gl2");
  await page.waitForFunction(() => window.lab?.frames.length > 4);
  await page.tap("#pause");
  const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
  let frame = 0;
  for (const [species, time] of [
    ["錦鯉", 303],
    ["異齒龍", 333],
    ["灣鱷", 407],
  ]) {
    const w = demo(species);
    if (process.env.FILM && frame) {
      await page.reload();
      await page.waitForFunction(() => window.lab?.frames.length > 4);
      await page.tap("#pause");
    }
    while (w.time < time - (process.env.FILM ? 5 : 0)) tick(w);
    const peer = w.animals[0].contact.peer;
    await page.evaluate((w) => {
      Object.assign(lab.world(), w);
      lab.v.reset();
    }, w);
    await tap("營運");
    await tap("動物清單");
    await tap(species + " 1");
    await page.waitForFunction(() =>
      document.querySelector("#needs")?.textContent.includes("互動中"),
    );
    await page.screenshot({ path: out + "/" + species + "選單.jpg" });
    await tap("雙隻同框");
    await page.waitForFunction(() =>
      document.querySelector("output").innerText.includes("＋"),
    );
    const film = !!process.env.FILM;
    if (film) {
      await page.waitForTimeout(1600);
      await page.evaluate(() => {
        lab.v.engine.stopRenderLoop();
        lab.v.engine.getDeltaTime = () => 50;
      });
    }
    for (const [j, size] of (film
      ? Array(60).fill(landscape)
      : [landscape, portrait, landscape]
    ).entries()) {
      if (film) {
        if (j && !(j % 2)) tick(w);
        const image = await page.evaluate(
          ({ w, j }) => {
            const { v } = lab;
            Object.assign(lab.world(), w);
            v.engine.beginFrame();
            v.draw(1, (j % 2) * 0.5);
            v.engine.endFrame();
            return v.engine
              .getRenderingCanvas()
              .toDataURL("image/jpeg", 0.96)
              .split(",")[1];
          },
          { w, j },
        );
        fs.writeFileSync(
          out + "/" + String(frame++).padStart(3, "0") + ".jpg",
          Buffer.from(image, "base64"),
        );
      } else {
        await page.setViewportSize(size);
        await page.waitForTimeout(1300);
      }
      const r = await page.evaluate(
        ({ peer, species }) => {
          const { v } = lab,
            cam = v.cam;
          const V = cam.target.constructor;
          const box = [];
          for (const id of [1, peer]) {
            const root = v.scene.transformNodes.find(
              (n) => n.name === "actor" && n.metadata.id === id,
            );
            const mesh = root.getChildMeshes().find((m) => m.skeleton);
            const verts = mesh.getPositionData(true);
            const vp = cam.viewport.toGlobal(innerWidth, innerHeight);
            const min = new V(Infinity, Infinity, Infinity),
              max = min.scale(-1);
            for (let i = 0; i < verts.length; i += 3) {
              const pt = V.Project(
                V.FromArray(verts, i),
                mesh.getWorldMatrix(),
                v.scene.getTransformMatrix(),
                vp,
              );
              min.minimizeInPlace(pt);
              max.maximizeInPlace(pt);
            }
            box.push({
              id,
              min: min.asArray(),
              max: max.asArray(),
              lod: root.metadata.lod,
            });
          }
          return {
            species,
            peer: v.companion,
            width: innerWidth,
            height: innerHeight,
            radius: cam.radius,
            box,
          };
        },
        { peer, species },
      );
      console.log(JSON.stringify(r));
      records.push(r);
      if (!film)
        await page.screenshot({
          path: out + "/" + species + size.width + ".jpg",
        });
      assert.equal(r.peer, peer);
      for (const { min, max } of r.box)
        assert(
          min[0] > 0 &&
            min[1] > 0 &&
            min[2] > 0 &&
            max[0] < r.width &&
            max[1] < r.height &&
            max[2] < 1,
        );
      assert.deepEqual(await page.evaluate(() => lab.world()), w);
    }
    if (film) continue;
    const radius = await page.evaluate(() => lab.v.cam.radius);
    await page.tap("#zoom");
    await page.waitForTimeout(400);
    assert((await page.evaluate(() => lab.v.cam.radius)) < radius);
    await page.tap("#track");
    assert.equal(await page.evaluate(() => lab.v.companion), 0);
    await page.tap("#home");
  }
  assert.deepEqual(errors, []);
  fs.writeFileSync(out + "/report.json", JSON.stringify(records, null, 2));
} finally {
  await b.close();
}
