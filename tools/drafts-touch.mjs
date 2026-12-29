import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { decodeDrawing } from "../src/plots.ts";
const out = process.env.OUT || "/tmp/drafts";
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
  p.setDefaultTimeout(45000);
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
  await point(37);
  const base = await state();
  assert.equal(empty.cash - base.cash, 40);
  await tap("建造");
  await tap("撤銷");
  assert.equal((await state()).land[37].type, "草地");
  await tap("建造");
  await tap("重做");
  assert.deepEqual(await state(), base);
  console.log("逐格撤銷與重做");
  const open = async () => {
    await tap("建造");
    await tap("自訂藍圖");
  };
  await open();
  await tap("框選兩角");
  await point(22);
  await point(37);
  await p.getByLabel("名稱", { exact: true }).fill("溪岸步道");
  await p.getByLabel("署名", { exact: true }).fill("園林組");
  await tap("保存藍圖");
  await snap("save");
  const [download] = await Promise.all([
    p.waitForEvent("download"),
    tap("匯出藍圖"),
  ]);
  const file = await download.path(),
    raw = fs.readFileSync(file, "utf8");
  const d = decodeDrawing(raw);
  assert.equal(d.plots.length, 2);
  assert.equal(d.author, "園林組");
  console.log("本機保存和離線匯出", d.name);
  await tap("取消");
  await tap("移除");
  const load = async (payload) => {
    const [chooser] = await Promise.all([
      p.waitForEvent("filechooser"),
      tap("匯入藍圖"),
    ]);
    await chooser.setFiles({
      name: "walk.json",
      mimeType: "application/json",
      buffer: Buffer.from(payload),
    });
  };
  await load(JSON.stringify({ ...d, kit: "unknown" }));
  await p.getByText(/不支援的藍圖版本/).waitFor();
  assert.deepEqual(await state(), base);
  await load(raw);
  await tap("選擇落點");
  await point(22);
  await p.getByText(/已有步道/).waitFor();
  assert.equal(await p.getByRole("button", { name: /確認施工/ }).count(), 0);
  assert.deepEqual(await state(), base);
  console.log("拒絕不符套組及碰撞");
  await tap("旋轉 90°");
  await tap("重新選點");
  await point(38);
  await by("確認施工 $40").waitFor();
  assert.deepEqual(await state(), base);
  await p.setViewportSize({ width: 390, height: 844 });
  await tap("向右移一格");
  await p.getByText(/需以步道連回入口/).waitFor();
  await tap("向左移一格");
  await by("確認施工 $40").waitFor();
  await snap("preview");
  await tap("確認施工 $40");
  const final = await state();
  assert.equal(final.cash, base.cash - 40);
  for (const i of [38, 39]) assert.equal(final.land[i].type, "步道");
  await tap("建造");
  await tap("撤銷");
  assert.deepEqual(await state(), base);
  await tap("建造");
  await tap("重做");
  assert.deepEqual(await state(), final);
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), final);
  await tap("建造");
  assert.ok(await by("撤銷").isDisabled());
  assert.deepEqual(errors, []);
  console.log("PASS 旋轉套用、批次撤銷重做及切園讀檔");
} finally {
  await browser.close();
}
