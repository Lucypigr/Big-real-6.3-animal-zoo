import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { demo, tick, catalog } from "../src/world.ts";
import { startWatch } from "../src/safety.ts";
import { recruit, inspectFence } from "../src/personnel.ts";
import { borrow } from "../src/finance.ts";
const dense = process.env.DENSE;
const wings = !!process.env.WINGS || !!dense;
const out = process.env.OUT || "/tmp/breach-fit";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 740, height: 420 },
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(120000);
  await p.goto(process.env.URL + "/?lab&gl2&fit" + (wings ? "&wings" : ""));
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  await p.tap("#pause");
  await p.evaluate(() => {
    const v = lab.v;
    v.engine.stopRenderLoop();
    window.pose = (id) => {
      v.engine.beginFrame();
      v.draw(0, 0);
      v.engine.endFrame();
      return v.scene.transformNodes.find(
        (n) => n.name === "actor" && n.metadata?.id === id,
      );
    };
  });
  const rows = [];
  const herd = !!process.env.HERD && !wings;
  const interval = process.env.PIVOT ? 1 : 5;
  for (const species of dense
    ? [dense]
    : wings
      ? Object.keys(catalog).filter((k) => catalog[k].domain === "飛行")
      : (process.env.HERD?.split(",") ?? [
          "非洲草原象",
          "阿馬加龍",
          "矛頜翼龍",
          "灣鱷",
        ])) {
    const w = demo(species);
    if (w.cash < 180) borrow(w, 600);
    recruit(w);
    w.personnel.shift = "停班";
    startWatch(w);
    assert.equal(inspectFence(w, w.land[66].type === "圍欄" ? 66 : 69), "");
    const frames = [];
    while (!w.watch.report && w.time < 2200) {
      tick(w);
      const e = w.watch.incident;
      if (herd && e?.stage === "隔離" && e.work && e.work % interval === 0)
        frames.push({ key: "轉身" + e.work, w: structuredClone(w) });
      if (!e || !["越界", "引導"].includes(e.stage)) continue;
      const a = w.animals.find((a) => a.id === e.id);
      if (!a.path.length) continue;
      const segment = 2 - a.path.length;
      const sample = dense ? w.time : Math.floor((segment + a.t) * 4);
      if (frames.at(-1)?.key !== e.stage + sample)
        frames.push({ key: e.stage + sample, w: structuredClone(w) });
    }
    if (dense)
      assert.ok(
        frames.length >= 16 && frames.some((f) => f.key.startsWith("引導")),
      );
    else assert.equal(frames.length, herd ? 15 + 40 / interval : 16, species);
    await p.evaluate(
      ({ w, herd }) => {
        const { v } = lab;
        const old = lab.world();
        for (const k of Object.keys(old)) delete old[k];
        Object.assign(old, w);
        v.reset();
        v.focus(w.watch.incident.id);
        v.cam.radius =
          lab.v.structures && new URLSearchParams(location.search).has("wings")
            ? 2.85
            : w.animals[0].species === "矛頜翼龍"
              ? 2.8
              : w.animals[0].species === "灣鱷"
                ? 4.2
                : 7;
        if (herd && w.animals[0].species !== "甲龍") v.cam.radius = 4.25;
        v.cam.beta = 1.03;
        v.cam.alpha = 0.64;
      },
      { w: frames[0].w, herd },
    );
    await p.waitForFunction((id) => {
      const root = pose(id);
      return (
        root?.metadata.lod === "" &&
        root.getChildMeshes().some((m) => m.skeleton) &&
        lab.v.scene.isReady()
      );
    }, frames[0].w.watch.incident.id);
    for (const { w: s, key } of frames) {
      const capture =
        wings ||
        key.endsWith("4") ||
        key.endsWith("3") ||
        key === "轉身20" ||
        key === "轉身15" ||
        key === "轉身25" ||
        key === "引導2";
      const { jpg, ...data } = await p.evaluate(
        ({ w, capture, checkGround }) => {
          const v = lab.v;
          Object.assign(lab.world(), w);
          const root = pose(w.watch.incident.id),
            c = v.position(w.watch.incident.door);
          const bounds = [];
          if (
            checkGround ||
            new URLSearchParams(location.search).has("wings")
          ) {
            for (const tile of [50, 52]) {
              const boxes = v.structures.get(tile);
              if (!boxes?.length) throw Error("missing geometry " + tile);
              bounds.push({ tile, boxes, min2: Infinity });
            }
          }
          let count = 0,
            max = 0,
            vertices = 0;
          for (const m of root.getChildMeshes().filter((m) => m.skeleton)) {
            const xyz = m.getPositionData(true, true);
            const mat = m.computeWorldMatrix(true).m;
            for (let j = 0; j < xyz.length; j += 3) {
              const a = xyz[j],
                b = xyz[j + 1],
                d = xyz[j + 2];
              const z = mat[2] * a + mat[6] * b + mat[10] * d + mat[14] - c.z;
              const y = mat[1] * a + mat[5] * b + mat[9] * d + mat[13] - c.y;
              vertices++;
              if (bounds.length) {
                const X = mat[0] * a + mat[4] * b + mat[8] * d + mat[12],
                  Y = y + c.y,
                  Z = z + c.z;
                for (const b of bounds)
                  for (const box of b.boxes) {
                    const dx = Math.max(0, box[0] - X, X - box[3]);
                    if (dx * dx >= b.min2) continue;
                    const dz = Math.max(0, box[2] - Z, Z - box[5]);
                    if (dx * dx + dz * dz >= b.min2) continue;
                    const dy = Math.max(0, box[1] - Y, Y - box[4]);
                    b.min2 = Math.min(b.min2, dx * dx + dy * dy + dz * dz);
                  }
              }
              if (Math.abs(z) > 0.11 || y < 0 || y > 1.4) continue;
              count++;
              max = Math.max(
                max,
                Math.abs(mat[0] * a + mat[4] * b + mat[8] * d + mat[12] - c.x),
              );
            }
          }
          return {
            ...(bounds.length
              ? {
                  clearance: bounds.map((b) => Math.sqrt(b.min2)),
                  boxes: bounds.map((b) => b.boxes.length),
                }
              : {}),
            vertices,
            count,
            max,
            lod: root.metadata.lod,
            heading: root.rotation.y,
            jpg:
              capture &&
              v.engine
                .getRenderingCanvas()
                .toDataURL("image/jpeg", 0.92)
                .split(",")[1],
          };
        },
        { w: s, capture, checkGround: herd },
      );
      assert.ok(data.vertices > 0 && data.lod === "");
      rows.push({ species, key, time: s.time, ...data });
      if (capture)
        fs.writeFileSync(
          out + "/" + species + key + ".jpg",
          Buffer.from(jpg, "base64"),
        );
    }
    const set = rows.filter((r) => r.species === species);
    console.log(species, set.length, Math.max(...set.map((r) => r.max)));
    if (wings) {
      assert.ok(
        set.every((r) => r.boxes.length === 2 && r.boxes.every((n) => n > 0)),
      );
      console.log(species, Math.min(...set.flatMap((r) => r.clearance)));
    }
    fs.writeFileSync(out + "/fit.json", JSON.stringify(rows, null, 2));
  }
  assert.ok(
    rows.every((r) => r.max < 1.25),
    "sampled vertex outside opening",
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
