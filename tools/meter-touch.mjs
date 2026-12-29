// Real foreground measurement through the in-game interface, using desktop Chromium.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT;
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 800, height: 500 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(90000);
  const world = JSON.parse(fs.readFileSync(process.env.PARK, "utf8"));
  await p.addInitScript(
    (world) =>
      localStorage.setItem(
        "biosphere.1.甲",
        JSON.stringify({ date: "2026-12-30", world }),
      ),
    world,
  );
  await p.goto((process.env.URL || "http://localhost:4173") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  for (const button of ["暫停", "存檔", "載入甲", "全園"]) await tap(button);
  const snapshot = await p.evaluate(() => lab.world());
  assert.equal(snapshot.time, world.time);
  const seconds = process.env.LONG ? 900 : 60;
  const panel = async () => {
    await tap("營運");
    await tap("效能實測");
  };
  await tap("繼續");
  await panel();
  await tap(seconds === 60 ? "量測 60 秒" : "量測 15 分鐘");
  await p.waitForFunction(
    () =>
      document.body.innerText.includes("暖機") &&
      document.querySelector("section").hidden,
  );
  console.log("warming up");
  await p.waitForFunction(
    () => localStorage.getItem("biosphere.benchmark.last"),
    null,
    { timeout: seconds * 1000 + 30000 },
  );
  const saved = await p.evaluate(() =>
    localStorage.getItem("biosphere.benchmark.last"),
  );
  await panel();
  const download = p.waitForEvent("download");
  await tap("下載量測 JSON");
  await (await download).saveAs(out + "/report.json");
  const data = JSON.parse(fs.readFileSync(out + "/report.json"));
  assert.deepEqual(data, JSON.parse(saved));
  assert.ok(
    data.end.tick > data.initial.tick &&
      data.elapsedMs >= seconds * 1000 &&
      data.p95 > 0,
  );
  assert.equal(data.minutes.length, seconds / 60);
  assert.equal(data.quality, "平衡");
  console.log(data);
  await p.screenshot({ path: out + "/report.jpg" });
  await tap("量測 15 分鐘");
  await tap("暫停");
  await panel();
  await p.getByText(/本次中止/).waitFor();
  assert.equal(
    await p.evaluate(() => localStorage.getItem("biosphere.benchmark.last")),
    saved,
  );
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
