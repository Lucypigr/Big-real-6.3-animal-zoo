import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { seniorAt } from "../src/growth.ts";
import { demo, tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/elder-ui107";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(90000);
  const tap = async (name) => {
    console.log(String(name));
    await p
      .getByRole("button", { name, exact: typeof name === "string" })
      .tap();
  };
  const parks = ["亞洲象", "長毛象"].map((name) => {
    const w = demo(name);
    w.time = seniorAt(w.animals[0]) - 1;
    tick(w);
    return w;
  });
  await p.addInitScript(
    (parks) =>
      parks.forEach((world, i) =>
        localStorage.setItem(
          "biosphere.1." + "甲乙"[i],
          JSON.stringify({ world, date: "2026-12-30" }),
        ),
      ),
    parks,
  );
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  await tap("暫停");
  for (const [i, w] of parks.entries()) {
    const a = w.animals[0];
    for (const name of [
      "存檔",
      "載入" + "甲乙"[i],
      "營運",
      "繁育與家譜",
      new RegExp(a.species + " 1 .*老年"),
    ])
      await tap(name);
    const el = p.locator("section");
    assert.match(
      await el.innerText(),
      i ? /頭頂長毛泛霜（推想）/ : /耳緣與長鼻浮現淡粉斑/,
    );
    assert.ok(await el.evaluate((e) => e.scrollWidth <= e.clientWidth + 1));
    await p.screenshot({ path: out + "/family" + i + ".jpg" });
    await tap("追蹤個體");
    await p.waitForFunction(() =>
      lab.v.scene.transformNodes.some(
        (m) =>
          m.name === "actor" && m.metadata?.id === 1 && m.metadata.lod === "",
      ),
    );
    assert.deepEqual(await p.evaluate(() => lab.world().animals[0]), a);
  }
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await b.close();
}
