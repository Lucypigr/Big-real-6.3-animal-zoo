import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/boundary-touch";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(120000);
  const tap = async (name) => {
    console.log(String(name));
    await p
      .getByRole("button", { name, exact: typeof name === "string" })
      .tap();
  };
  const state = () => p.evaluate(() => lab.world());
  const shot = async (name) => {
    assert.ok(
      await p
        .locator("section")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
    await p.screenshot({ path: out + "/" + name + ".jpg" });
  };
  // Accelerate only the waits. Use the authoritative simulation for every tick.
  const advance = async (n) => {
    const w = await state();
    for (let i = 0; i < n; i++) tick(w);
    await p.evaluate((snapshot) => {
      Object.assign(lab.world(), snapshot);
      lab.v.rebuild();
    }, w);
  };
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  await tap("暫停");
  await tap("存檔");
  await tap("空地新園");
  await tap("營運");
  await tap("混養管理");
  await tap("雙區演練園");
  await tap("獵豹與梅花鹿 $3378");
  if(process.env.ALERT){
    await tap("追逐預警時暫停");
    await tap("追蹤獵食者與獵物");
    await tap("1×");await tap("2×");await tap("繼續");
    await p.getByRole("button",{name:/追逐預警 · 6 秒/}).waitFor();
    const warning=await state();
    assert.equal(warning.time,warning.mixing.alerts[0].since);
    assert.equal(await p.locator("#pause").textContent(),"繼續");
    await shot("paused");
    await tap(/追逐預警 · 6 秒/);
    await shot("respond");
    const inView=await p.getByRole("button",{name:"緊急分流 $30"}).evaluate(el=>{
      const r=el.getBoundingClientRect(),box=el.parentElement.getBoundingClientRect();
      return r.top>=box.top && r.bottom<=box.bottom;
    });
    assert.ok(inView);
    await tap("緊急分流 $30");
    const resolved=await state();
    assert.equal(resolved.time,warning.time);
    assert.equal(resolved.cash,warning.cash-30);
    assert.equal(resolved.mixing.rescues,1);
    assert.equal(resolved.mixing.alerts.length,0);
    await tap("存檔");await tap("存入甲");await tap("空地新園");
    await tap("存檔");await tap("載入甲");
    assert.deepEqual(await state(),resolved);
    await tap("繼續");
    await p.waitForFunction(t=>lab.world().time>t,warning.time);
    assert.equal((await state()).mixing.rescues,1);
    assert.deepEqual(errors,[]);
    console.log("PASS alert",warning.time,resolved.cash);
  }else{
  await tap("追蹤獵食者與獵物");
  await advance(26);
  assert.equal((await state()).animals[0].action, "伏低觀察");
  await p.waitForFunction(
    () =>
      lab.v.companion === 2 &&
      [1, 2].every((id) =>
        lab.v.scene.transformNodes.some(
          (n) =>
            n.name === "actor" &&
            n.metadata?.id === id &&
            n.getChildMeshes().some((m) => m.skeleton),
        ),
      ),
  );
  await shot("stalk");
  await advance(13);
  const before = await state();
  assert.deepEqual(
    before.animals.map((a) => a.action),
    ["追逐", "逃避"],
  );
  await shot("run");
  await tap("營運");
  await tap("混養管理");
  await shot("alert");
  await tap("隔離試算");
  await shot("plan");
  await tap("修築隔離圍欄 $45");
  const safe = await state();
  assert.equal(safe.land[112].type, "圍欄");
  assert.equal(safe.cash, before.cash - 45);
  assert.equal(safe.mixing.mode, "分隔");
  await tap("建造");
  await tap("撤銷");
  assert.deepEqual(await state(), before);
  await tap("建造");
  await tap("重做");
  assert.deepEqual(await state(), safe);
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), safe);
  await tap("營運");
  await tap("開園");
  await tap("營運");
  await advance(1200);
  const opened = await state();
  assert.ok(opened.views > 0);
  assert.equal(opened.mixing.injuries, 0);
  await shot("open");
  assert.deepEqual(errors, []);
  console.log("PASS", opened.views, opened.cash);
  }
} finally {
  await b.close();
}
