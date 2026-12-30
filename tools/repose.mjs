import { chromium } from "playwright";
import { demo, catalog, tick, edit } from "../src/world.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
const cervical = !!process.env.CERVICAL;
const rain = !!process.env.RAIN;
const swimAlert = !!process.env.SWIM_ALERT;
const startled = !!process.env.ALERT;
const recovering = !!process.env.RECOVERY;
const out = process.env.OUT;
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 832, height: 496 },
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 240));
  });
  p.setDefaultTimeout(80000);
  await p.goto((process.env.URL || "http://localhost:4173") + "/?gl2&lab");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await p.tap("#pause");
  await p.evaluate(() => {
    lab.v.engine.stopRenderLoop();
    lab.v.quality(1);
  });
  for (const [s, c] of Object.entries(catalog)) {
    if (process.env.ONLY && !process.env.ONLY.split(",").includes(c.asset))
      continue;
    if (swimAlert && c.domain !== "水生") continue;
    if (rain && c.domain === "水生") continue;
    const w = demo(s, swimAlert),
      a = w.animals[0];
    const samples = [];
    let focus = 1;
    if (rain) {
      assert.equal(edit(w, 111, "林木"), "");
      w.rainUntil = 900;
      const sheltered = () =>
        w.animals.find(
          (a) => a.action === "林緣避雨" || a.action === "雨中潛伏",
        );
      while (!sheltered() && w.time < 900) tick(w);
      focus = sheltered().id;
      for (let t = 0; t <= 22; t++) {
        if ([0, 9, 22].includes(t)) samples.push(structuredClone(w));
        tick(w);
      }
    } else if (swimAlert) {
      assert.equal(edit(w, 66, "拆除"), "");
      for (let t = 0; t <= 30; t++) {
        if ([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 25, 30].includes(t))
          samples.push(structuredClone(w));
        tick(w);
      }
    } else if (startled) {
      assert.equal(edit(w, a.p - 16, "拆除"), "");
      assert.equal(a.journal.at(-1).kind, "施工警戒");
      for (const age of [0, 1, 7, 15, 30]) {
        const state = structuredClone(w);
        state.time = 30;
        state.animals[0].journal.at(-1).at = 30 - age;
        samples.push(state);
      }
    } else if (recovering) {
      a.health = 48;
      assert.equal(edit(w, a.p, "治療"), "");
      // Same idle clip phase at every sample isolates the additive pose.
      for (const age of [0, 3, 12, 22, 30]) {
        const state = structuredClone(w);
        state.time = 30;
        state.animals[0].journal.at(-1).at = 30 - age;
        samples.push(state);
      }
    } else {
      while (w.time < 6000 && a.action !== "休息") tick(w);
      assert.equal(a.action, "休息");
      for (let k = 0; k <= 70; k++) {
        if (k) tick(w);
        if ((cervical ? [0, 4, 8, 12, 20, 34, 58, 62, 66, 70] : [0, 6, 20, 64, 70]).includes(k)) samples.push(structuredClone(w));
      }
    }
    const start = samples[0].time;
    const shots = await p.evaluate(
      async ({ samples, c, swimAlert, rain, focus, cervical }) => {
        const v = lab.v;
        const apply = (w) => Object.assign(lab.world(), w);
        apply(samples[0]);
        v.reset();
        if (rain) v.weather(true);
        v.focus(focus, 0, !swimAlert && !rain);
        function draw() {
          v.engine.beginFrame();
          v.draw(0, 0);
          v.engine.endFrame();
        }
        const actor = () =>
          v.scene.transformNodes.find(
            (n) => n.name === "actor" && n.metadata.id === focus,
          );
        const ready = async () => {
          for (let r = 0; r < 120; r++) {
            draw();
            if (actor()?.metadata.lod === "" && v.scene.isReady()) return;
            await new Promise((resolve) => setTimeout(resolve, 60));
          }
          throw Error("rig not ready");
        };
        await ready();
        const bird = c.domain === "飛行",
          fish = c.domain === "水生";
        v.cam.alpha = Math.PI - actor().rotation.y + (bird ? -2.13 : 1.38);
        if (!fish && !rain) v.cam.radius *= bird ? 0.86 : 0.74;
        if (cervical) {
          v.cam.alpha=Math.PI-actor().rotation.y+1.28;
          v.cam.beta=1.32;
          v.cam.radius=c.length*1.46;
        }
        if (swimAlert) {
          v.cam.alpha = -Math.PI / 2;
          v.cam.beta = 0.76;
          v.cam.radius = c.length * 0.88;
        }
        const result = [];
        for (const w of samples) {
          apply(w);
          await ready();
          draw();
          const body = actor()
            .getChildMeshes()
            .find((m) => m.skeleton);
          const joint = (name) =>
            body.skeleton.bones
              .find((b) => b.name === name)
              .getTransformNode()
              .computeWorldMatrix(true)
              .getTranslation()
              .asArray();
          const lids = actor()
            .getChildMeshes()
            .find((m) => m.name === "eyelids");
          const attitude = () =>
            body.skeleton.bones
              .find((b) => b.name === "head")
              .getTransformNode()
              .computeWorldMatrix(true)
              .asArray()
              .slice(0, 12);
          const rotation = attitude();
          const head = joint("head");
          const shot = v.engine
            .getRenderingCanvas()
            .toDataURL("image/jpeg", 0.96)
            .split(",")[1];
          draw();
          const drift = Math.hypot(
            ...joint("head").map((n, i) => n - head[i]),
            ...attitude().map((v, i) => v - rotation[i]),
          );
          if (JSON.stringify(w) !== JSON.stringify(lab.world()))
            throw Error("world mutation");
          result.push({
            shot,
            head,
            rotation,
            drift,
            closed: !!lids?.isEnabled(),
            neck: cervical ? [0,3,6,9,11].map(i=>joint("neck_"+i)) : undefined,
            foot: bird ? joint("Foot_L") : null,
          });
        }
        return result;
      },
      { samples, c, swimAlert, rain, focus, cervical },
    );
    console.log(
      c.asset,
      start,
      shots.map((x) => +x.closed).join(""),
      shots.map((x) => x.drift.toFixed(5)).join(","),
    );
    shots.forEach(({ shot }, i) =>
      fs.writeFileSync(
        out + "/" + c.asset + i + ".jpg",
        Buffer.from(shot, "base64"),
      ),
    );
    if (cervical) {
      fs.writeFileSync(out+"/"+c.asset+".json",JSON.stringify(shots.map(({shot,...s})=>s)));
      assert.equal(shots[4].closed,true);
      assert.equal(shots.at(-1).closed,false);
    } else if (rain) {
      assert.equal(shots.length, 3);
    } else if (swimAlert) {
      assert.ok(shots.length === 16 && shots.every((s) => !s.closed));
      assert.ok(
        Math.hypot(...shots.at(-1).head.map((v, i) => v - shots[0].head[i])) >
          1.2,
      );
    } else if (recovering || startled) {
      const rotation = shots[2].rotation;
      const distance = (s) =>
        Math.hypot(...s.rotation.map((v, i) => v - rotation[i]));
      assert.ok(
        distance(shots[0]) > 0.01 && distance(shots[4]) > 0.01,
        c.asset + " no reaction",
      );
      assert.equal(shots[1].closed, c.domain !== "水生");
      if (c.domain === "飛行") assert.deepEqual(shots[2].foot, shots[0].foot);
      fs.writeFileSync(
        out + "/" + c.asset + ".json",
        JSON.stringify(shots.map(({ shot, ...s }) => s)),
      );
    } else assert.equal(shots[2].closed, c.domain !== "水生");
    assert.ok(shots.every((s) => s.drift < 0.0001));
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
