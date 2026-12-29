import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/access";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(90000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  await p.addInitScript(() => {
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (target, ...rest) {
      if (this instanceof GainNode && target instanceof DynamicsCompressorNode)
        window.mixGain = this;
      return connect.call(this, target, ...rest);
    };
  });
  const by = (name) => p.getByRole("button", { name, exact: true });
  const tap = (name) => by(name).tap();
  const ready = () => p.waitForFunction(() => window.lab?.frames.length >= 3);
  const open = async () => {
    await tap("存檔");
    await tap("閱讀與輔助");
  };
  const shot = (file) => p.screenshot({ path: out + "/" + file + ".jpg" });
  const size = () =>
    p.locator("#access").evaluate((el) => getComputedStyle(el).fontSize);
  const intact = async () => {
    const hidden = await p.evaluate(() => {
      const panel = document.querySelector("section");
      const targets = Array.from(
        document.querySelectorAll("footer button,header button,aside button"),
      ).filter((b) => !b.hidden);
      return [
        panel.scrollWidth - panel.clientWidth,
        ...targets
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return (
              document.elementFromPoint(
                r.x + r.width / 2,
                r.y + r.height / 2,
              ) !== el
            );
          })
          .map((el) => el.textContent),
      ];
    });
    assert.deepEqual(hidden, [0]);
  };
  const pausedWorld = () => p.evaluate(() => lab.world());
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await ready();
  await tap("暫停");
  const original = await pausedWorld();
  await open();
  assert.equal(await size(), "15px");
  for (const name of [
    "特大字",
    "高對比與形狀提示",
    "寬行距",
    "降低動態",
    "音效字幕",
  ]) {
    await tap(name);
    assert.equal(await by(name).getAttribute("aria-pressed"), "true");
  }
  assert.equal(await size(), "19px");
  assert.equal(await p.evaluate(() => lab.v.cam.inertia), 0);
  await intact();
  await shot("reading");
  await tap("環境音");
  const slider = p.getByRole("slider", { name: "音效音量" });
  await slider.scrollIntoViewIfNeeded();
  const box = await slider.boundingBox();
  await p.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  assert.equal(await slider.inputValue(), "50");
  await p.waitForFunction(
    () => window.mixGain && Math.abs(mixGain.gain.value - 0.2) < 0.001,
  );
  await tap("環境音");
  await p.setViewportSize({ width: 844, height: 390 });
  await intact();
  await slider.scrollIntoViewIfNeeded();
  await shot("volume");
  assert.deepEqual(await pausedWorld(), original);
  console.log("PASS 字級、行距、對比、慣性、實際音量");
  await tap("營運");
  await tap("自然導覽");
  await p.waitForFunction(
    () =>
      parseFloat(document.querySelector("#timeline").style.transform.slice(7)) >
      0.1,
  );
  const angle = await p.evaluate(() => lab.v.cam.alpha);
  await p.waitForFunction(
    () =>
      parseFloat(document.querySelector("#timeline").style.transform.slice(7)) >
      0.46,
  );
  assert.equal(await p.evaluate(() => lab.v.cam.alpha), angle);
  assert.equal(
    await p.locator("#shade").evaluate((el) => el.style.opacity),
    "0",
  );
  await tap("結束導覽");
  await tap("存檔");
  await tap("空地新園");
  await tap("建造");
  await tap("步道 $20");
  const [x, y] = await p.evaluate(() => {
    const v = lab.v,
      vec = v.position(22);
    const r = vec.constructor.Project(
      vec,
      v.cam.getWorldMatrix().constructor.Identity(),
      v.scene.getTransformMatrix(),
      v.cam.viewport.toGlobal(innerWidth, innerHeight),
    );
    return [r.x, r.y];
  });
  await p.touchscreen.tap(x, y);
  await p.locator("#ear").waitFor({ state: "visible" });
  assert.equal(await p.locator("#ear").textContent(), "施工聲");
  assert.equal((await pausedWorld()).land[22].type, "步道");
  await shot("caption");
  await p.locator("#ear").waitFor({ state: "hidden" });
  console.log("PASS 導覽降動態、關音效後仍有實際施工字幕");
  await p.reload();
  await ready();
  await tap("暫停");
  await open();
  assert.equal(await size(), "19px");
  assert.equal(await by("環境音").getAttribute("aria-pressed"), "false");
  assert.equal(await slider.inputValue(), "50");
  assert.equal(await p.evaluate(() => lab.v.cam.inertia), 0);
  await tap("還原閱讀與音量");
  assert.equal(await size(), "15px");
  assert.equal(await slider.inputValue(), "60");
  assert.ok((await p.evaluate(() => lab.v.cam.inertia)) > 0);
  assert.deepEqual(errors, []);
  console.log("PASS 重載及還原設定");
} finally {
  await b.close();
}
