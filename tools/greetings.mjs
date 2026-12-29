import { chromium } from "playwright";
import { demo, catalog, tick } from "../src/world.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/greetings";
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
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(90000);
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  await p.tap("#pause");
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  for (const [species, entry] of Object.entries(catalog)) {
    if (process.env.ONLY && !process.env.ONLY.split(",").includes(entry.asset))
      continue;
    const w = demo(species);
    // The default Dimetrodon pair parts at tick 10. Use a reproducible
    // second park with a long enough encounter for all five samples.
    if (entry.asset === "sail") w.seed = 4;
    let frames = [];
    while (w.time < 5000) {
      tick(w);
      const a = w.animals[0];
      if (!a.contact) continue;
      const age = w.time - a.contact.since;
      if (age === 0) frames = [];
      if ([0, 3, 6, 9, 12].includes(age)) frames.push(structuredClone(w));
      if (age === 12) break;
    }
    assert.equal(frames.length, 5, species);
    const peer = frames[0].animals[0].contact.peer;
    await p.evaluate((w) => {
      Object.assign(lab.world(), w);
      lab.v.reset();
    }, frames[0]);
    await tap("營運");
    await tap("動物清單");
    await tap(species + " 1");
    await p.waitForFunction(() =>
      document.querySelector("#needs").textContent.includes("互動中"),
    );
    await p.waitForFunction(
      () =>
        lab.v.scene.isReady() &&
        lab.v.scene.transformNodes.some(
          (n) =>
            n.name === "actor" && n.metadata.id === 1 && n.metadata.lod === "",
        ),
    );
    await tap("雙隻同框");
    await p.waitForFunction(
      (peer) => lab.v.companion === peer && lab.v.scene.isReady(),
      peer,
    );
    const framing = () =>
      p.evaluate(() => ({
        radius: lab.v.cam.radius,
        alpha: lab.v.cam.alpha,
        beta: lab.v.cam.beta,
        actors: lab.v.scene.transformNodes
          .filter((n) => n.name === "actor")
          .filter((n) => n.getChildMeshes().some((m) => m.skeleton))
          .map((n) => [n.metadata.id, n.metadata.lod, n.rotation.y]),
      }));
    const shot = await framing();
    console.log(species, JSON.stringify(shot));
    await p.screenshot({ path: out + "/" + entry.asset + "pair.jpg" });
    await p.waitForFunction(
      ({ peer, near }) =>
        lab.v.companion === peer &&
        lab.v.scene.isReady() &&
        [1, peer].every((id) =>
          lab.v.scene.transformNodes.some(
            (n) =>
              n.name === "actor" &&
              n.metadata.id === id &&
              (near
                ? n.metadata.lod === ""
                : ["", "-mid"].includes(n.metadata.lod)),
          ),
        ),
      { peer, near: entry.domain === "飛行" },
      { timeout: 15000 },
    );
    const rows = [];
    for (const [i, frame] of frames.entries()) {
      const info = await p.evaluate(
        ({ frame, peer }) => {
          const { v } = lab,
            world = lab.world();
          Object.assign(world, frame);
          const before = JSON.stringify(world);
          v.draw(0, 0);
          if (JSON.stringify(world) !== before)
            throw Error("render changed world");
          const joints = [1, peer].map((id) => {
            const actor = v.scene.transformNodes.find(
              (n) => n.name === "actor" && n.metadata.id === id,
            );
            const rig = actor.getChildMeshes().find((m) => m.skeleton).skeleton;
            const joint = rig.bones
              .find((b) => b.name === "head")
              .getTransformNode();
            return joint.rotationQuaternion.asArray();
          });
          return { tick: world.time, joints };
        },
        { frame, peer },
      );
      assert.ok(info.joints.flat().every(Number.isFinite));
      rows.push(info);
      await p.screenshot({ path: out + "/" + entry.asset + i + ".jpg" });
    }
    assert.ok(
      rows.some(
        (row) => JSON.stringify(row.joints) !== JSON.stringify(rows[0].joints),
      ),
    );
    fs.writeFileSync(
      out + "/" + entry.asset + ".json",
      JSON.stringify({ species, peer, shot, rows }),
    );
    console.log(species, peer, rows[0].tick, rows.at(-1).tick);
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
