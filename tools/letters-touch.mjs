import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/letter2";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await b.newPage({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});
const errors = [];
p.on("dialog", (d) => d.accept());
p.on("pageerror", (e) => {
  console.log(e.message);
  errors.push(e.message);
});
p.setDefaultTimeout(60000);
const button = (name) => p.getByRole("button", { name, exact: true });
const tap = async (name) => {
  await button(name).tap();
  console.log(name);
};
const snap = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
const state = () => p.evaluate(() => lab.world());
const done = () =>
  p.waitForFunction(() => lab.world().institute?.current?.due === undefined);
try {
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  await tap("存檔");
  await tap("赤狐園");
  await tap("營運");
  await tap("圖鑑與研究");
  await tap("設置研究站 $260");
  await tap("園內");
  await tap("赤狐圖鑑");
  await tap("開設解說");
  await tap("返回圖鑑");
  await tap("河谷來信");
  await tap("回信給河谷小學");
  assert.equal((await state()).institute.letters, undefined);
  await tap("1×");
  await tap("2×");
  await tap("繼續");
  await p.waitForFunction(() =>
    lab.world().institute.cases.some((n) => n.lessons > 0),
  );
  await p.getByText(/第一封邀請已開放/).waitFor();
  await snap("open");
  await tap("回信給河谷小學");
  assert.ok((await state()).institute.letters.active);
  await button("提交成果").tap();
  await tap("回信給溪口守望隊");
  await tap("回到研究站");
  await tap("園內");
  await tap("赤狐圖鑑");
  await tap("救援 $65");
  await done();
  await tap("檢疫 $40");
  await done();
  if ((await state()).institute.current.phase === "待治療") {
    await tap("康復 $55");
    await done();
  }
  await snap("release");
  await tap("原棲地放歸");
  await tap("返回圖鑑");
  await tap("河谷來信");
  await tap("提交成果");
  await tap("暫停");
  await snap("reply");
  const w = await state();
  assert.equal(w.institute.letters.history.length, 2);
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual((await state()).institute, w.institute);
  assert.deepEqual(errors, []);
  console.log(w.institute.letters);
} finally {
  await b.close();
}
