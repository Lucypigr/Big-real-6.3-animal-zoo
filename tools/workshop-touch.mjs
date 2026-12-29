import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/kit-stills";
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
  p.setDefaultTimeout(90000);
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
  await tap("空地新園");
  const empty = await state();
  await tap("建造");
  await tap("步道 $20");
  await point(22);
  const base = await state();
  const choose = async (i) => {
    await tap("建造");
    await tap("模組茶屋");
    await point(i);
  };
  const confirm = async () =>
    p.getByRole("button", { name: /^確認(興建|改裝)/ }).tap();
  await choose(37);
  await snap("kit");
  await tap("實景預覽");
  await snap("preview");
  assert.deepEqual(await state(), base);
  await tap("返回設計");
  await p.getByLabel("柱組").selectOption("束柱");
  await tap("套用涼亭");
  await tap("復原部件");
  await tap("重做部件");
  await tap("匯出設計");
  const field = p.getByLabel("茶屋設計碼");
  const code = await field.inputValue();
  assert.equal(JSON.parse(code).屋面, "拱棚");
  await tap("套用茶坊");
  await field.fill(code);
  await tap("匯入設計");
  await tap("實景預覽");
  await snap("canopy");
  await confirm();
  const built = await state();
  assert.deepEqual(built.land[37].house, JSON.parse(code));
  await tap("建造");
  await tap("撤銷");
  assert.deepEqual(await state(), base);
  await tap("建造");
  await tap("重做");
  assert.deepEqual(await state(), built);
  await choose(37);
  await tap("套用茶坊");
  await confirm();
  const remodel = await state();
  assert.ok(remodel.salvage > 0);
  assert.equal(remodel.land[37].house.屋面, "雙坡");
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), remodel);
  await p.evaluate(() => lab.v.visitSite(37));
  await snap("interior");
  await tap("全園");
  await choose(37);
  await p.getByRole("button", { name: /^拆除 .*回收/ }).tap();
  const cleared = await state();
  assert.equal(cleared.land[37].type, "草地");
  assert.ok(cleared.salvage > remodel.salvage);
  assert.deepEqual(errors, []);
  console.log(
    "PASS 模組茶屋選址、兩款實景、換件、交換碼、施工與復原、改裝、存讀、室內及拆除回收",
  );
} finally {
  await browser.close();
}
