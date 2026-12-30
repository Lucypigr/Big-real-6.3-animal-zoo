import { tick } from "../src/world.ts";
import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/croc131";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message.slice(0, 125));
  });
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(90000);
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  await p.goto((process.env.URL || "http://127.0.0.1:4835") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  for (const [name, asset] of [
    ["密西西比短吻鱷", "alligator"],
    ["澳洲淡水鱷", "freshie"],
  ]) {
    console.log(name);
    await tap("存檔");
    await tap(name + "園");
    for (const item of [
      "營運",
      "繁育與家譜",
      name + " 1 · 雌 · 成年",
      "與 雄 2 配對",
      "追蹤個體",
    ])
      await tap(item);
    const w = await p.evaluate(() => lab.world());
    assert.equal(w.animals[0].brood.sire, 2);
    const draw = async (key) => {
      await p.evaluate((s) => Object.assign(lab.world(), s) && true, w);
      await p.waitForFunction(
        () =>
          lab.v.scene.isReady() &&
          lab.v.scene.transformNodes.some(
            (n) =>
              n.name === "actor" &&
              n.metadata?.id === 1 &&
              n.metadata.lod === "" &&
              n
                .getChildMeshes()
                .some(
                  (m) =>
                    m.skeleton &&
                    m.material.bumpTexture?.isReady() &&
                    m.material.metallicTexture?.isReady() &&
                    m.material.albedoTexture?.isReady(),
                ),
          ),
      );
      const data = await p.evaluate((key) => {
        const v = lab.v,
          actor = v.scene.transformNodes.find(
            (n) => n.name === "actor" && n.metadata?.id === 1,
          );
        v.cam.alpha = -Math.PI / 2 - actor.rotation.y + (key === "feed" ? 0.72 : 0.16);
        v.cam.beta = 1.08;
        v.cam.radius = lab.world().animals[0].species === "密西西比短吻鱷" ? 4.7 : 3.55;
        return lab.frames.length;
      },key);
      await p.waitForFunction((n) => lab.frames.length > n + 2, data);
      await p.screenshot({ path: out + "/" + asset + "-" + key + ".jpg" });
    };
    for (let i = 0; i < 1800 && !(w.animals[0].t > 0.15); i++) tick(w);
    assert.ok(w.animals[0].t > 0.15);
    for (let i = 0; i < 3; i++) {
      await draw(i);
      tick(w);
      tick(w);
    }
    for (let i=0;i<1500 && !(w.land[w.animals[0].p].type==="池塘" && w.animals[0].t>.1);i++) tick(w);
    assert.equal(w.land[w.animals[0].p].type,"池塘");
    await draw("water");
    for (let i = 0; i < 1800 && w.animals[0].action !== "進食"; i++) tick(w);
    assert.equal(w.animals[0].action, "進食");
    for (let j = 0; j < 14; j++) tick(w);
    await draw("feed");
    for (
      let i = 0;
      i < 1800 &&
      !w.animals.some(
        (a) => a.parents && a.journal?.some((e) => e.kind === "進食"),
      );
      i++
    )
      tick(w);
    const child = w.animals.find((a) => a.parents);
    assert.ok(child.journal.some((e) => e.kind === "進食"));
    await p.evaluate((s) => Object.assign(lab.world(), s) && true, w);
    for (const label of ["存檔", "存入甲", "空地新園", "存檔", "載入甲"])
      await tap(label);
    assert.deepEqual(await p.evaluate(() => lab.world()), w);
    await tap("營運");
    await tap("繁育與家譜");
    await p
      .getByRole("button", {
        name: new RegExp("^" + name + " " + child.id + " ·"),
      })
      .tap();
    await p.screenshot({ path: out + "/" + asset + "-family.jpg" });
    await tap("追蹤個體");
    await tap("全園");
    console.log("PASS", name, child.id, w.time);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
