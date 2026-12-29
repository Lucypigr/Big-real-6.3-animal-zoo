import { flightRadius, trackingRadius } from "../src/portrait.ts";
import { growth } from "../src/growth.ts";
import fs from "node:fs";
import { chromium } from "playwright";
import { demo, tick } from "../src/world.ts";
import profiles from "../src/raptors.json" with { type: "json" };
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await b.newPage({
    viewport: process.env.PORTRAIT
      ? { width: 390, height: 844 }
      : { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 160));
  });
  page.on("dialog", (d) => d.accept());
  page.setDefaultTimeout(65000);
  await page.goto(process.env.URL + "/?lab&gl2");
  await page.waitForFunction(() => window.lab?.frames.length > 4);
  await page.tap("#pause");
  await page.evaluate(() => lab.v.engine.stopRenderLoop());
  const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
  for (const [name, profile] of Object.entries(profiles)) {
    await tap("存檔");
    if (process.env.JUVENILE) await tap("示範園含幼體");
    await tap(name + "園");
    await tap("追蹤");
    await page.waitForFunction(() => {
      const v = lab.v;
      v.engine.beginFrame();
      v.draw(0, 0);
      v.engine.endFrame();
      return (
        v.scene.isReady() &&
        lab.v.scene.transformNodes.some(
          (m) =>
            m.name === "actor" && m.metadata.id === 1 && m.metadata.lod === "",
        )
      );
    });
    const w = demo(name, !!process.env.JUVENILE);
    assert.equal(
      await page.evaluate(() => lab.world().animals[0].rearedSince),
      w.animals[0].rearedSince,
    );
    assert.equal(
      await page.evaluate(() => lab.world().animals[0].species),
      name,
    );
    const tips = [];
    let idleWidth;
    const edge = profile.speed === 0.25 ? 20 : 18,
      first = 32 + edge,
      second = first + edge,
      end = second + edge,
      meal = profile.speed === 0.25 ? 200 : 192;
    const landing = !!process.env.LANDING;
    let folded = false,
      extended = false;
    for (const t of process.env.TRAY
      ? [meal - 10, meal - 4, meal, meal + 10]
      : process.env.CONTACT
        ? [1, 10, 15, 20, end, meal, meal + 5, meal + 10, meal + 14, meal + 18]
        : [
            15,
            32,
            ...(landing ? [33, 34, 36] : []),
            42,
            first - 1,
            first,
            first + 4,
            first + 8,
            second,
            second + 8,
            ...(landing ? [end - 8, end - 6, end - 5, end - 3, end - 1] : []),
            end,
            meal + 10,
          ]) {
      while (w.time < t) tick(w);
      const capture =
        !process.env.NO_SHOTS &&
        (!process.env.CONTACT || [15, meal + 10, meal + 14].includes(t));
      const { info, image, edgeNdc, lens, contact } = await page.evaluate(
        ({ w, snapshot, landing, span, end }) => {
          Object.assign(lab.world(), w);
          const v = lab.v;
          v.cam.alpha = w.time < 32 || w.time > 92 ? -0.17 : -1.14;
          v.cam.beta = w.time >= 40 && w.time <= 92 ? 0.68 : 1.34;

          if (
            landing &&
            ((w.time >= end - 8 && w.time <= end) ||
              (w.time >= 32 && w.time <= 36))
          ) {
            v.cam.alpha = -1.31;
            v.cam.beta = 1.32;
          }
          v.engine.beginFrame();
          v.draw(0, 0);
          v.engine.endFrame();
          const root = v.scene.transformNodes.find(
            (m) => m.name === "actor" && m.metadata.id === 1,
          );
          const m = root.getChildMeshes().find((m) => m.skeleton);
          // Check the actual skinned mesh after a skipped approach, when the
          // fold weight alone can look correct while wings are still spread.
          if (
            w.animals[0].rearedSince !== undefined &&
            !(m.morphTargetManager.getTarget(1)?.influence > 0.98)
          )
            throw Error("missing juvenile in flight");
          const xyz = m.getPositionData(true, true);
          let left = Infinity,
            right = -Infinity;
          for (let i = 0; i < xyz.length; i += 3) {
            left = Math.min(left, xyz[i]);
            right = Math.max(right, xyz[i]);
          }
          const mat = m
            .computeWorldMatrix(true)
            .multiply(v.scene.getTransformMatrix()).m;
          let edgeNdc = 0;
          for (let i = 0; i < xyz.length; i += 3) {
            const clip = (k) =>
              xyz[i] * mat[k] +
              xyz[i + 1] * mat[k + 4] +
              xyz[i + 2] * mat[k + 8] +
              mat[k + 12];
            const d = clip(3);
            if (!(d > 0)) throw Error("vertex behind camera");
            edgeNdc = Math.max(
              edgeNdc,
              Math.abs(clip(0) / d),
              Math.abs(clip(1) / d),
            );
          }
          let contact;
          if (landing) {
            const base = m.getVerticesData("position"),
              mat = m.getWorldMatrix().m;
            const goal = v.position(w.time <= 36 ? 84 : 81);
            let height = Infinity,
              x = 0,
              z = 0,
              n = 0;
            for (let i = 0; i < xyz.length; i += 3) {
              if (base[i + 1] >= (0.04 * span) / 3.5) continue;
              const at = (k) =>
                xyz[i] * mat[k] +
                xyz[i + 1] * mat[k + 4] +
                xyz[i + 2] * mat[k + 8] +
                mat[k + 12];
              height = Math.min(height, at(1) - goal.y);
              x += at(0) - goal.x;
              z += at(2) - goal.z;
              n++;
            }
            contact = {
              height,
              x: x / n,
              z: z / n,
              distance: Math.hypot(
                root.position.x - goal.x,
                root.position.z - goal.z,
              ),
            };
          }
          return {
            contact,
            edgeNdc,
            lens: [
              v.engine.getAspectRatio(v.cam),
              v.cam.fov,
              v.cam.alpha + root.rotation.y,
              v.cam.beta,
            ],
            image: snapshot
              ? v.engine
                  .getRenderingCanvas()
                  .toDataURL("image/jpeg", 0.94)
                  .split(",")[1]
              : null,
            info: [
              m.skeleton.bones.length,
              m.morphTargetManager?.getTarget(0).influence,
              m.material.bumpTexture?.isReady(),
              m.material.metallicTexture?.isReady(),
              m.skeleton.bones
                .find((j) => j.name === "wing_tip_L")
                .getTransformNode().absolutePosition.y,
              root.position.y,
              v.cam.radius,
              right - left,
            ],
          };
        },
        {
          w,
          snapshot: capture && !process.env.UI,
          landing,
          span: profile.span,
          end,
        },
      );
      console.log(
        profile.asset,
        t,
        JSON.stringify({ info, edgeNdc, lens, contact }),
      );
      if (landing && ((t >= 32 && t <= 34) || (t >= end - 5 && t <= end))) {
        assert.ok(
          contact.distance < 0.001,
          "ground slide " + profile.asset + " " + t,
        );
        assert.ok(
          Math.abs(contact.height) < 0.018,
          "toe height " + profile.asset + " " + t + " " + contact.height,
        );
      }
      assert.ok(edgeNdc < 1, "clipped " + profile.asset + " " + t);
      assert.equal(info[0], 55);
      assert.ok(info[2] && info[3]);
      if (t === first || t === second) {
        assert.equal(w.animals[0].t, 0);
        assert.ok(info[5] > 0.9, "mid-flight height");
        // The portrait clearance predates the landscape fit introduced in 0.1.64.
        const [aspect, fov, angle, beta] = lens;
        if (aspect <= 1) assert.ok(info[6] > profile.span * 2);
        const size = growth(w.animals[0], w.time).scale;
        const expected = Math.max(
          trackingRadius(name, size, aspect, fov, beta),
          flightRadius(profile.span * size, aspect, fov, angle, beta),
        );
        assert.ok(
          Math.abs(info[6] - expected) < 1e-5,
          "auto framing " + info[6] + " / " + expected,
        );
      }
      if (t === 15) idleWidth = info[7];
      if (t === end) {
        assert.ok(info[5] < 0.2);
        assert.ok(info[7] < idleWidth * 1.25, "wings remain open on landing");
      }
      if (t === meal - 10) assert.equal(info[5], 0);
      if (t === meal - 4) assert.ok(info[5] > 0 && info[5] < 0.1);
      if (t === meal || t === meal + 10) assert.equal(info[5], 0.1);
      if (t === meal + 10) assert.equal(w.animals[0].action, "進食");
      if (t >= first && t <= second) tips.push(info[4]);
      folded ||= info[1] > 0.9;
      extended ||= info[1] < 0.1;
      if (process.env.CONTACT && ![15, meal + 10, meal + 14].includes(t))
        continue;
      if (capture) {
        const path =
          (process.env.OUT || "/tmp") + "/" + profile.asset + t + ".jpg";
        if (process.env.UI) await page.screenshot({ path });
        else fs.writeFileSync(path, Buffer.from(image, "base64"));
      }
    }
    if (!process.env.CONTACT && !process.env.TRAY) {
      assert.ok(folded && extended);
      assert.ok(Math.max(...tips) - Math.min(...tips) > 0.1);
    }
    await tap("全園");
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
