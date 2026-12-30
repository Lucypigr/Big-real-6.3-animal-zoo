// Read-only smoke test against the original Pages URL in a fresh profile.
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { catalog } from "../src/fauna.ts";
import { extinct } from "../src/institute.ts";
const url = process.env.LOCAL_PAGES === "1" ? "http://127.0.0.1:4166/Big-real-6.3-animal-zoo/" : "https://lucypigr.github.io/Big-real-6.3-animal-zoo/";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const hash = (b) => createHash("sha256").update(b).digest("hex");
try {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(90000);
  const errors = [],
    seen = new Map();
  page.setDefaultTimeout(85000);
  page.on("dialog", (d) => d.accept());
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (!r.url().startsWith(url)) return;
    const key =
      new URL(r.url()).pathname.slice(new URL(url).pathname.length) ||
      "index.html";
    if (!r.ok()) errors.push([key, r.status()]);
    seen.set(key, r);
  });
  const check = async (file) => {
    const response = seen.get(file);
    assert.ok(response, file);
    const actual = hash(await response.body());
    assert.equal(actual, hash(readFileSync("dist/" + file)), file);
    console.log(file, actual);
  };
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await check("index.html");
  await page.waitForFunction(() => !document.querySelector("#arrival")?.open);
  await check("era.js");
  for(const file of seen.keys())if(file.startsWith("assets/"))await check(file);
  await page.evaluate(async()=>{const r=await fetch("./forecast.worker.js");await r.arrayBuffer()});
  await check("forecast.worker.js");
  const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
  await tap("暫停");
  await tap("更多");
  await tap("沉浸式新手教學（測試版）");
  await tap("開始教學");
  await page.waitForSelector("#valley[data-chapter='1']");
  await tap("放大");
  await page.waitForSelector("#valley[data-step='1']");
  await tap("交接本");
  await tap("返回原園區");
  await page.waitForSelector("#valley",{state:"hidden"});
  console.log("PASS live handover and return");
  await tap("更多");await tap("示範園區");
  const roster = page.locator(".roster-search small");
  const names = Object.keys(catalog);
  assert.equal(await roster.innerText(), names.length + " 種符合");
  console.log(await roster.innerText());
  await page.getByLabel("篩選物種").selectOption("史前");
  assert.equal(
    await roster.innerText(),
    names.filter(extinct).length + " 種符合",
  );
  console.log("史前", await roster.innerText());
  await tap("巨刺龍園");
  await tap("追蹤");
  await tap("更多");await tap("存檔");await tap("存入甲");await tap("載入甲");
  await page.waitForFunction(() =>
    performance
      .getEntriesByType("resource")
      .some((e) => e.name.includes("/gigantspinosaurus.glb")),
  );
  await check("gigantspinosaurus.glb");
  await tap("繼續");
  await page.waitForTimeout(3000);
  await tap("暫停");
  await page.screenshot({ path: process.env.OUT || "/tmp/era-live.jpg" });
  await tap("更多");await tap("示範園區");await tap("雙谷大園");await tap("建造");await tap("園區擴地");
  await tap("擴建至 45×45");await tap("建造");await tap("園區擴地");assert.match(await page.locator("section").innerText(),/2025/);
  await tap("俯瞰全園");await page.waitForTimeout(1500);await page.screenshot({path:(process.env.OUT||"/tmp/era-live.jpg")+".park.jpg"});
  console.log("PASS live 30 to 45");
  await tap("更多");
  await tap("示範園區");
  await tap("東溪市集園");
  await tap("營運");
  await tap("員工與後勤");
  await tap("補給排程");
  await tap("巡迴補給 $180");
  await tap("批次派送 11 站");
  await tap("順路試算");
  assert.match(await page.locator("section").innerText(), /待完成 11 站/);
  await tap("關閉面板");
  await tap("更多");
  await tap("存檔");
  await tap("存入乙");
  await tap("載入乙");
  await tap("營運");
  await tap("員工與後勤");
  await tap("補給通道檢查");
  await tap("茶屋 AE4 · 後門卸貨 AE6");
  await page.waitForTimeout(1500);
  await page.screenshot({path:(process.env.OUT||"/tmp/era-live.jpg")+".market.jpg"});
  console.log("PASS market 11 stops, restore and locate AE6", url);
  assert.deepEqual(errors, []);
  console.log("PASS", seen.size);
} finally {
  await browser.close();
}
