import { chromium } from "playwright";
import { demo, tick, catalog } from "../src/world.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
function corner(species) {
  const w = demo(species);
  for (let i = 0; i < 3500; i++) {
    const before = structuredClone(w);
    tick(w);
    const a = w.animals.find(
      (a, k) =>
        a.path.length &&
        a.arrivalFrom !== undefined &&
        before.animals[k]?.p !== a.p &&
        Math.abs(a.p - a.arrivalFrom) !== Math.abs(a.path[0] - a.p) &&
        ![a.arrivalFrom, a.p, a.path[0]].some((p) => w.land[p].type === "食臺"),
    );
    if (!a) continue;
    const frames = [before, structuredClone(w)];
    for (
      let j = 0;
      j < (["水生", "飛行"].includes(catalog[species].domain) ? 2 : 5);
      j++
    ) {
      tick(w);
      frames.push(structuredClone(w));
    }
    return {
      frames,
      id: a.id,
      radius:
        catalog[species].domain === "水生"
          ? 1.45
          : catalog[species].domain === "飛行"
            ? 2.4
            : 4.25,
    };
  }
  throw Error(species);
}
const out = process.env.OUT;
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 600, height: 400 },
    hasTouch: true,
  });
  p.setDefaultTimeout(45000);
  const errors = [],
    rows = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await p.tap("#pause");
  await p.evaluate(() => {
    const v = lab.v;
    v.engine.stopRenderLoop();
    v.quality(1);
    window.paint = () => {
      v.engine.beginFrame();
      v.draw(0, 0);
      v.engine.endFrame();
      return v.scene.transformNodes.find(
        (n) => n.name === "actor" && n.metadata?.id === window.subject,
      );
    };
    window.frame = ({ id, radius }) => {
      window.subject = id;
      v.focus(id);
      Object.assign(v.cam, { alpha: -1.55, beta: 0.72, radius });
    };
  });
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  for (const [species, { asset }] of Object.entries(catalog)) {
    const { frames, ...subject } = corner(species);
    await p.evaluate(
      ([first, s]) => {
        Object.assign(lab.world(), first);
        lab.v.reset();
        frame(s);
      },
      [frames.shift(), subject],
    );
    await p.waitForFunction(() => paint()?.metadata.lod === "");
    await p.evaluate((rest) => {
      for (const w of rest) {
        Object.assign(lab.world(), w);
        paint();
      }
    }, frames);
    const snap = async (label) => {
      const { jpeg, ...pose } = await p.evaluate(() => {
        const n = paint();
        return {
          yaw: n.rotation.y,
          position: n.position.asArray(),
          lod: n.metadata.lod,
          jpeg: lab.v.engine
            .getRenderingCanvas()
            .toDataURL("image/jpeg", 0.94)
            .split(",")[1],
        };
      });
      fs.writeFileSync(
        out + "/" + asset + "-" + label + ".jpg",
        Buffer.from(jpeg, "base64"),
      );
      assert.equal(pose.lod, "");
      return pose;
    };
    const a = await snap("before");
    await tap("存檔");
    await tap("存入甲");
    await tap("載入甲");
    assert.ok(
      await p.evaluate(
        () =>
          JSON.stringify(lab.world()) ===
            JSON.stringify(
              JSON.parse(localStorage.getItem("biosphere.1.甲")).world,
            ) &&
          !!localStorage.getItem("biosphere.1.切換前") &&
          lab.v.scene.transformNodes.every((n) => n.name !== "actor"),
      ),
    );
    await p.evaluate((s) => {
      frame(s);
      paint();
    }, subject);
    const c = await snap("after"),
      d = c.yaw - a.yaw;
    const row = {
      species,
      time: frames.at(-1).time,
      id: subject.id,
      degrees: (Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) * 180) / Math.PI,
      meters: Math.hypot(...c.position.map((x, i) => x - a.position[i])),
    };
    rows.push(row);
    console.log(row);
  }
  fs.writeFileSync(out + "/results.json", JSON.stringify(rows, null, 2));
  assert.deepEqual(errors, []);
  assert.ok(rows.every((r) => r.degrees < 1e-5 && r.meters < 1e-6));
} finally {
  await b.close();
}
