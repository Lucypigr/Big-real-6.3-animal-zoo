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
  const crowns = process.argv.includes("--crowns");
  const marine = process.argv.includes("--marine");
  const parks = (marine ? ["港灣鼠海豚","普通魚龍"] : crowns ? ["原角龍", "迅猛龍"] : ["亞洲象", "長毛象"]).map(
    (name) => {
      const w = demo(name);
      w.time = seniorAt(w.animals[0]) - 1;
      tick(w);
      return w;
    },
  );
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
      "更多","存檔",
      "載入" + "甲乙"[i],
      "動物",
      "繁育與家譜",
      new RegExp(a.species + " 1 .*老年"),
    ])
      await tap(name);
    const el = p.locator("section");
    assert.match(
      await el.innerText(),
      marine ? (i ? /背側浮現波狀斑列/ : /肩背浮現冷灰細斑/) : crowns
        ? i
          ? /後頸羽尖轉淡/
          : /頸盾外緣浮現淺色斑帶/
        : i
          ? /頭頂長毛泛霜（推想）/
          : /耳緣與長鼻浮現淡粉斑/,
    );
    assert.ok(await el.evaluate((e) => e.scrollWidth <= e.clientWidth + 1));
    await p.screenshot({ path: out + "/family" + i + ".jpg" });
    if (crowns || marine) {
      await tap("個體巡診與高齡照護");
      await tap("聘請獸醫 $120");
      await tap("安排高齡照護");
      assert.match(await el.innerText(), /高齡照護待診/);
      const read = () => p.evaluate(() => lab.world().vet.rounds);
      const rounds = await read();
      assert.deepEqual(Object.keys(rounds), ["1"]);
      assert.equal(rounds[1].comfortSince, w.time);
      await tap("改回一般日巡");
      assert.equal((await read())[1].comfortSince, undefined);
      await tap("安排高齡照護");
      for (const n of ["更多","存檔","存入甲","上一層","示範園區","空地新園","更多","存檔","載入甲"])
        await tap(n);
      assert.deepEqual(await read(), rounds);
      const resumed = await p.evaluate(() => lab.world());
      const appointment = resumed.vet.rounds[1];
      for (let step = 0; step < 900 && !appointment.checks; step++) tick(resumed);
      assert.equal(appointment.checks, 1);
      assert.equal(appointment.due, appointment.last + 600);
      console.log(a.species, "完診", appointment.last, "下次", appointment.due);
      await tap("動物");
      await tap("獸醫巡診");
      await tap("個體名單");
      await tap(a.species + " #1");
      await p.screenshot({ path: out + "/scheduled" + i + ".jpg" });
    }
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
