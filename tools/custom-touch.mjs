import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const out = process.env.OUT || "/tmp/custom232";
fs.mkdirSync(out, { recursive: true });
const p = await b.newPage({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});
const errors = [];
p.on("pageerror", (e) => {
  errors.push(e.message);
  console.log(e.message);
});
p.on("dialog", (d) => d.accept());
p.setDefaultTimeout(90000);
const button = (name) => p.getByRole("button", { name, exact: true });
const tap = async (name) => {
  await button(name).tap();
  console.log(name);
};
const snap = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
const state = () => p.evaluate(() => lab.world());
try {
  await p.goto((process.env.URL || "http://127.0.0.1:4194") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  const original = await state();
  await tap("存檔");
  await tap("園區與情境交換");
  await p.getByLabel("作品名稱").fill("北灣之約");
  await p.getByLabel("署名", { exact: true }).fill("候鳥");
  async function download(name, filename) {
    const done = p.waitForEvent("download");
    await tap(name);
    const file = await done;
    await file.saveAs(out + "/" + filename);
  }
  async function open(filename) {
    const ready = p.waitForEvent("filechooser");
    await tap("選擇交換檔");
    await (await ready).setFiles(out + "/" + filename);
  }

  await p.locator(".exchange summary").tap();
  await p
    .getByLabel("挑戰", { exact: true })
    .selectOption({ label: "自訂任務" });
  await p.getByLabel("限時秒數").fill("120");
  await p.getByLabel("目標1").selectOption({ label: "不同物種" });
  await p.getByLabel("數量1").fill("1");
  await p.getByLabel("目標2").selectOption({ label: "不同物種" });
  await tap("預覽試玩");
  await p.getByText("目標不可重複").waitFor();
  assert.deepEqual(await state(), original);
  await p.getByLabel("目標2").selectOption({ label: "最低健康" });
  await p.getByLabel("數量2").fill("90");
  await snap("design");
  await download("匯出挑戰情境", "custom.json");
  await tap("預覽試玩");
  await button("備份並開啟").waitFor();
  await snap("preview");
  await open("custom.json");
  await tap("備份並開啟");
  const initial = await state();
  assert.equal(initial.expedition.custom.seconds, 120);
  for (const name of ["建造", "八區藍圖", "興建第 1 期 · $3500", "繼續"])
    await tap(name);
  await p.waitForFunction(() => lab.world().expedition.result === "過關");
  await tap("暫停");
  await tap("營運");
  await tap("旅程目標");
  await snap("win");
  const result = (await state()).expedition;
  await tap("重試本園");
  const retry = await state();
  assert.equal(retry.expedition.best, result.score);
  assert.equal(retry.time, 0);
  assert.deepEqual(retry.expedition.custom, initial.expedition.custom);
  assert.deepEqual(errors, []);
  console.log("PASS", result.score);
} finally {
  await b.close();
}
