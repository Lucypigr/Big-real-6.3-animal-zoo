import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { demo, tick } from "../src/world.ts";
import { begin, familyContact } from "../src/family.ts";
const out = process.env.OUT || "/tmp/parent72";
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
  await tap("暫停");
  for (const species of ["普氏野馬", "灣鱷", "黑鳶", "白腹海鵰", "哈斯特鷹"]) {
    if (process.env.ONLY && species !== process.env.ONLY) continue;
    const w = demo(species);
    assert.equal(begin(w, 1, 2), "");
    let parent, kind;
    for (let t = 0; t < 8000; t++) {
      tick(w);
      const a = w.animals[2];
      if (a?.memory?.at !== w.time) continue;
      parent = w.animals.find((b) => b.id === a.memory.peer);
      kind = familyContact(a, parent, w.time);
      if (kind) break;
    }
    assert.ok(kind, species);
    const child = w.animals[2];
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate((w) => {
      const world = lab.world();
      for (const key of Object.keys(world)) if (!(key in w)) delete world[key];
      Object.assign(world, w);
      lab.v.reset();
    }, w);
    await tap("營運");
    await tap("繁育與家譜");
    await page
      .getByRole("button", {
        name: new RegExp("^" + species + " " + child.id + " ·"),
      })
      .tap();
    const label = kind + " " + parent.id;
    assert.ok((await page.locator("#family").innerText()).includes(label));
    if (species === "普氏野馬") {
      await page.waitForFunction(
        (id) =>
          lab.v.scene.transformNodes.some(
            (n) =>
              n.name === "actor" &&
              n.metadata.id === id &&
              n.metadata.lod === "",
          ) && lab.v.scene.isReady(),
        child.id,
      );
      await page.evaluate(
        () =>
          new Promise((resolve) => {
            let frames = 0;
            const obs = lab.v.scene.onAfterRenderObservable.add(() => {
              if (++frames === 3) {
                lab.v.scene.onAfterRenderObservable.remove(obs);
                resolve();
              }
            });
          }),
      );
      const status = await page.locator("output").boundingBox();
      assert.ok(status && status.y + status.height < 160);
      assert.equal(
        await page.evaluate(() => document.elementFromPoint(150, 200).tagName),
        "CANVAS",
      );
      await page.screenshot({ path: out + "/panel.jpg" });
    }
    await tap(parent.id === 1 ? "與母同框" : "與父同框");
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForFunction(
      ({ label, ids }) =>
        document
          .querySelector("output")
          .innerText.includes(label.split(" ")[0]) &&
        ids.every((id) =>
          lab.v.scene.transformNodes.some(
            (n) =>
              n.name === "actor" &&
              n.metadata.id === id &&
              n
                .getChildMeshes()
                .some((m) => m.skeleton && m.material.isReady(m)),
          ),
        ),
      { label, ids: [parent.id, child.id] },
    );
    await page.screenshot({ path: out + "/" + w.animals[0].species + ".jpg" });
    assert.deepEqual(await page.evaluate(() => lab.world()), w);
    console.log(species, w.time, child.id, label);
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
