import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const out = process.env.OUT || "/tmp/shareproof";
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
  await download("匯出署名園區", "park.json");
  await p.locator(".exchange summary").tap();
  console.log("toggle");
  await p.getByRole("combobox", { name: "挑戰" }).selectOption({ index: 1 });
  await p.getByRole("combobox", { name: "地圖" }).selectOption({ index: 3 });
  await p.getByLabel("種子").fill("29987");
  await snap("form");
  await download("匯出挑戰情境", "task.json");
  await p.locator(".exchange summary").tap();
  console.log("toggle");
  fs.writeFileSync(
    out + "/bad.json",
    fs.readFileSync(out + "/park.json", "utf8").replace("北灣", "東灣"),
  );
  await open("bad.json");
  await p.getByText(/校驗失敗/).waitFor();
  assert.ok(await button("備份並開啟").isHidden());
  assert.deepEqual(await state(), original);
  await open("task.json");
  await button("備份並開啟").waitFor();
  await snap("preview");
  await tap("備份並開啟");
  const w = await state();
  assert.equal(w.expedition.seed, 29987);
  assert.equal(w.expedition.region, 3);
  assert.equal(w.expedition.stage, 1);
  assert.equal(w.time, 0);
  assert.equal(w.animals.length, 0);
  await snap("challenge");
  await tap("存檔");
  await tap("園區與情境交換");
  await open("park.json");
  await tap("備份並開啟");
  assert.deepEqual(await state(), original);
  await tap("存檔");
  await tap("切換前");
  assert.deepEqual(await state(), w);
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
