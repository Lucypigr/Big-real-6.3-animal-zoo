import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/service-kit-stills";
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
  p.on("dialog", (d) => d.accept());
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(24000);
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  const ready = () => p.waitForFunction(() => window.lab?.frames.length > 2);
  await ready();
  const by = (name) => p.getByRole("button", { name, exact: true });
  const tap = (name) => by(name).tap();
  const snap = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  const state = () => p.evaluate(() => lab.world());
  const point = async (i) => {
    const [x, y] = await p.evaluate((i) => {
      const { v } = lab,
        a = v.position(i);
      const r = a.constructor.Project(
        a,
        v.cam.getWorldMatrix().constructor.Identity(),
        v.scene.getTransformMatrix(),
        v.cam.viewport.toGlobal(innerWidth, innerHeight),
      );
      return [r.x, r.y];
    }, i);
    await p.touchscreen.tap(x, y);
  };
  await tap("暫停");
  await tap("存檔");
  await tap("示範園");
  const choose = async (kind, i) => {
    await tap("建造");
    await tap("模組" + kind);
    await point(i);
    await p.getByLabel("家具", { exact: true }).waitFor();
  };
  const confirm = () =>
    p.getByRole("button", { name: /^確認(興建|改裝)/ }).tap();
  let lodge;
  for (const [kind, i, part, name] of [
    ["驛站", 21, "雙扶手椅", "lodge"],
    ["禮品店", 36, "典藏櫃", "gift"],
  ]) {
    const before = await state();
    await choose(kind, i);
    await p.getByLabel("家具", { exact: true }).selectOption(part);
    await p.getByLabel("柱組", { exact: true }).selectOption("束柱");
    await tap("匯出設計");
    const box = p.getByLabel(kind + "設計碼");
    const raw = await box.inputValue();
    if (lodge) {
      await box.fill(lodge);
      await tap("匯入設計");
      await p.getByText("請至模組驛站匯入此設計").waitFor();
    } else lodge = raw;
    await tap("套用涼亭");
    await box.fill(raw);
    await tap("匯入設計");
    await tap("實景預覽");
    await snap(name);
    assert.deepEqual(await state(), before);
    await confirm();
    const built = await state();
    assert.deepEqual(built.land[i].house, JSON.parse(raw));
    assert.equal(built.land[i].type, kind);
    await tap("建造");
    await tap("撤銷");
    assert.deepEqual(await state(), before);
    await tap("建造");
    await tap("重做");
    assert.deepEqual(await state(), built);
    console.log(kind, "ok");
  }
  await tap("營運");
  await tap("團體與驛站");
  await tap("開放分組入園");
  await tap("返回營運");
  await tap("禮品店營運");
  await tap("禮品店 (7,3)");
  await tap("招募櫃員 $55");
  await tap("近看門面");
  const w = await state();
  assert.ok(w.land[36].gift.open && w.parties);
  await snap("shop");
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), w);
  await tap("營運");
  await tap("團體與驛站");
  await tap("查看驛站 7・2");
  await snap("stop");
  assert.deepEqual(errors, []);
  console.log(
    "PASS 兩種模組服務建築、跨類型偵錯、預覽、施工、復原重做、聘員、團體與重載",
  );
} finally {
  await browser.close();
}
