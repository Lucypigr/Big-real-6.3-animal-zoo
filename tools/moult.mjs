import { chromium } from "playwright";
import { catalog } from "../src/world.ts";
import { moult, moultText } from "../src/moult.ts";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/moult254";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 700, height: 416 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [],
    rows = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(60000);
  const tap = async (name) => {
    console.log(name);
    await p.getByRole("button", { name, exact: true }).tap();
  };
  await p.goto((process.env.URL || "http://localhost:4268") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  await tap("暫停");
  for (const s of ["梅花鹿", "白尾鹿", "印度花鹿", "北極狐"]) {
    for (const name of [
      "存檔",
      s + "園",
      "營運",
      "園區氣象",
      "啟用四季循環",
      "返回營運",
      "動物清單",
      s + " 2",
    ])
      await tap(name);
    const w = await p.evaluate(() => lab.world());
    const a = w.animals[1];
    assert.ok(w.climate);
    const note = moultText(w, a);
    await p.waitForFunction(
      (text) => document.querySelector("#needs")?.textContent.includes(text),
      note,
    );
    await tap("頭部特寫");
    await tap("全園");
    const length = catalog[s].length;
    const frames = await p.evaluate(
      async ({ length, fox, times }) => {
        const v = lab.v,
          world = lab.world(),
          saved = world.time;
        const actor = () =>
          v.scene.transformNodes.find(
            (n) => n.name === "actor" && n.metadata.id === 2,
          );
        const draw = () => {
          v.engine.beginFrame();
          v.draw(0, 0);
          v.engine.endFrame();
        };
        v.focus(2);
        for (let i = 0; i < 160; i++) {
          if (actor()?.metadata.lod === "" && v.scene.isReady()) break;
          await new Promise((r) => setTimeout(r, 55));
        }
        const root = actor();
        if (root?.metadata.lod !== "") throw Error("missing near LOD");
        const data = [];
        for (const t of times) {
          world.time = t;
          v.cam.alpha = Math.PI - root.rotation.y + 1.21;
          v.cam.beta = 1.31;
          v.cam.radius = length * (fox ? 1.43 : 1.93);
          draw();
          draw();
          const m = root.getChildMeshes().find((m) => m.skeleton);
          const scales = m.skeleton.bones
            .filter((b) => b.name.startsWith("antler_"))
            .map((b) => b.getTransformNode().scaling.x);
          const c = m.getVerticesData("color");
          let mean = 0;
          for (let i = 0; i < c.length; i += 4) mean += c[i];
          data.push({
            t,
            scales,
            mean: mean / (c.length / 4),
            image: v.engine
              .getRenderingCanvas()
              .toDataURL("image/jpeg", 0.94)
              .split(",")[1],
          });
        }
        world.time = saved;
        return data;
      },
      {
        length,
        fox: s === "北極狐",
        times:
          s === "印度花鹿" ? [1900, 2700, 3900, 6300] : [300, 1500, 3300, 6300],
      },
    );
    for (const [i, { image, ...frame }] of frames.entries()) {
      const cycle = moult(a, frame.t);
      fs.writeFileSync(
        out + "/" + catalog[s].asset + i + ".jpg",
        Buffer.from(image, "base64"),
      );
      console.log(s, frame);
      rows.push({ s, ...frame, ...cycle });
      if (s !== "北極狐") {
        assert.equal(frame.scales.length, 2);
        for (const x of frame.scales)
          assert.ok(Math.abs(x - Math.max(0.001, cycle.antler)) < 0.001);
      }
    }
    if (s !== "印度花鹿")
      assert.ok(Math.abs(frames[0].mean - frames[2].mean) > 0.01);
    assert.deepEqual(await p.evaluate(() => lab.world()), w);
  }
  assert.deepEqual(errors, []);
  fs.writeFileSync(out + "/rows.json", JSON.stringify(rows, null, 2) + "\n");
} finally {
  await b.close();
}
