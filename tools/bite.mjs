import { traySlot } from "../src/provisions.ts";
import { center, step } from "../src/terrain.ts";
import { demo, tick, x, z } from "../src/world.ts";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT;
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    hasTouch: true,
    viewport: { width: 768, height: 432 },
  });
  const errors = [],
    results = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(process.env.URL + "/?lab&gl2");
  await page.waitForFunction(() => window.lab?.frames.length > 5);
  await page.tap("#pause");
  for (const [species, mode, rise = 0] of process.argv.includes("--queue") ? [] : process.argv.includes("--shore") ? [["基龍","進食"],["澳洲淡水鱷","進食"]] : [
    ["異齒龍", "飲水", 1],
    ["灣鱷", "進食"],
    ["異齒龍", "進食"],
    ["異齒龍", "飲水"],
    ["灣鱷", "飲水"],
    ["異齒龍", "飲水", -1],
  ]) {
    if (process.env.MEALS_ONLY && mode !== "進食") continue;
    const w = demo(species, !!process.env.YOUNG),
      a = w.animals[0];
    while (a.action !== mode && w.time < 400) tick(w);
    assert.equal(a.action, mode);
    const tag = species + mode + (rise > 0 ? "high" : rise < 0 ? "low" : "");
    for (const t of w.land) if (t.type === "池塘") t.h += rise;
    await page.evaluate((w) => {
      const { v } = lab;
      v.engine.stopRenderLoop();
      v.engine.getDeltaTime = () => 100;
      Object.assign(lab.world(), w);
      v.reset();
      v.quality(1);
      const a = w.animals[0];
      const focus = v.position(a.p);
      if (a.action === "飲水") {
        if (a.species === "異齒龍") focus.z += 2.05;
        else focus.x += 1.45;
      }
      focus.y += 0.29 + w.land.find((t) => t.type === "池塘").h * 0.52;
      v.cam.target.copyFrom(focus);
      v.cam.alpha = a.species === "灣鱷" && a.action === "飲水" ? -1.56 : 0.12;
      v.cam.beta = 1.33;
      v.cam.radius = 1.6;
    }, w);
    await page.waitForFunction(() => {
      const { v } = lab;
      v.draw(0, 0);
      return v.scene.transformNodes.some(
        (n) =>
          n.name === "actor" && n.metadata.id === 1 && n.metadata.lod === "",
      );
    });
    await page.waitForTimeout(450);
    const count = a.timer,
      slot = traySlot(a.mealPortion ?? 0),
      p = a.p;
    const trace = [];
    for (let i = 0; i < count; i++) {
      const data = await page.evaluate((w) => {
        const { v } = lab;
        Object.assign(lab.world(), w);
        v.engine.beginFrame();
        v.draw(1, 0);
        v.engine.endFrame();
        const root = v.scene.transformNodes.find(
          (n) => n.name === "actor" && n.metadata.id === 1,
        );
        const mesh = root.getChildMeshes().find((m) => m.skeleton);
        const V = root.position.constructor;
        const base = mesh.getVerticesData("position"),
          vertices = mesh.getPositionData(true);
        const world = mesh.getWorldMatrix();
        const bite = v.scene.meshes.find(
          (m) => m.name === "bite" && m.metadata?.recipient === 1 && m.isEnabled(),
        );
        let chin = Infinity,
          min = Infinity,
          nearest = Infinity;
        for (let j = 0; j < vertices.length; j += 3) {
          if (base[j] < 1.4) continue;
          const u = V.TransformCoordinates(V.FromArray(vertices, j), world);
          chin = Math.min(chin, u.y);
          if (base[j] > 1.596) min = Math.min(min, u.y);
          if (bite) nearest = Math.min(nearest, V.Distance(u, bite.position));
        }
        return {
          chin,
          min,
          nearest,
          pads: mesh.skeleton.bones
            .filter((b) => b.name.endsWith("Foot"))
            .map((b) =>
              b
                .getTransformNode()
                .computeWorldMatrix(true)
                .getTranslation()
                .asArray(),
            ),
          ripple: v.scene.meshes.some(
            (m) => m.name === "sip" && m.isEnabled() && m.visibility > 0.02,
          ),
          bite: bite?.position.asArray(),
          pos: root.position.asArray(),
          angle: root.rotation.y,
          image: v.engine
            .getRenderingCanvas()
            .toDataURL("image/jpeg", 0.94)
            .split(",")[1],
        };
      }, w);
      const { image, ...sample } = data;
      fs.writeFileSync(
        out + "/" + tag + String(i).padStart(2, "0") + ".jpg",
        Buffer.from(image, "base64"),
      );
      trace.push(sample);
      if (i < count - 1) tick(w);
    }
    const low = Math.min(...trace.map((t) => t.chin));
    if (mode === "進食") {
      const start = [center(x(p)) + slot.x, 0.105, center(z(p)) + slot.z];
      for (const row of trace.slice(0, 9)) assert.deepEqual(row.bite, start);
      const contactGap = trace[8].nearest;
      console.log(tag, "pre-lift", contactGap);
      assert.ok(contactGap < 0.03, "咬合前吻部尚未到達餌魚");
      const padHeights = trace.flatMap((r) => r.pads.map((p) => p[1]));
      const lowestPad = Math.min(...padHeights);
      assert.ok(padHeights.length === count * 4 && lowestPad > 0);

      const grip = Math.max(...trace.slice(12, 19).map((q) => q.nearest));
      const lift = Math.max(...trace.map((q) => q.bite?.[1] ?? 0));
      console.log(tag, low, grip, lift);
      assert(
        low > 0.078 &&
          low < 0.115 &&
          grip < 0.12 &&
          lift > 0.2 &&
          !trace.at(-1).bite,
      );
      results.push({
        species,
        mode,
        count,
        start,
        chinMinimum: low,
        contactGap,
        lowestPad,
        maxGripDistance: grip,
        lift,
      });
    } else {
      const contact = species === "異齒龍" ? trace.slice(12, 19) : trace;
      const immersion =
        0.047 + step * rise - Math.min(...contact.map((q) => q.min));
      const ripples = trace.filter((q) => q.ripple).length;
      const rootRange =
        Math.max(...trace.map((q) => q.pos[1])) -
        Math.min(...trace.map((q) => q.pos[1]));
      console.log(tag, immersion, ripples, rootRange);
      assert(
        immersion > 0 && immersion < 0.15 && ripples > 0 && rootRange < 0.001,
      );
      results.push({
        species,
        mode,
        count,
        rise,
        immersion,
        ripples,
        rootRange,
      });
    }
    fs.writeFileSync(out + "/" + tag + ".json", JSON.stringify(trace));
    assert.deepEqual(await page.evaluate(() => lab.world()), w);
  }
  const queue = demo("異齒龍");
  while (queue.time < 80) tick(queue);
  assert.equal(queue.animals[0].path[0], queue.animals[1].p);
  await page.evaluate((w) => {
    lab.v.engine.stopRenderLoop();
    const { v } = lab;
    Object.assign(lab.world(), w);
    v.reset();
    v.cam.target.copyFrom(v.position(w.animals[0].p));
  }, queue);
  await page.waitForFunction(() => {
    lab.v.draw(0, 0);
    return lab.v.scene.transformNodes.some(
      (n) => n.name === "actor" && n.metadata.id === 1,
    );
  });
  const waiting = await page.evaluate(() => {
    const { v } = lab;
    return [0, 0.45, 0.95].map((f) => {
      v.draw(1, f);
      return v.scene.transformNodes
        .find((n) => n.name === "actor" && n.metadata.id === 1)
        .position.asArray();
    });
  });
  assert(waiting.every((p) => p.every((v, i) => v === waiting[0][i])));
  assert.deepEqual(errors, []);
  fs.writeFileSync(
    out + "/report.json",
    JSON.stringify({ results, waiting }, null, 2),
  );
} finally {
  await browser.close();
}
