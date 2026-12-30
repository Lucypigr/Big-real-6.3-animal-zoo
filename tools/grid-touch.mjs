import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/brush-stills";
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
  p.setDefaultTimeout(30000);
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
  const base = await state();
  const trees=()=>p.evaluate(()=>lab.v.scene.meshes.filter(m=>m.name==="canopy"&&m.metadata?.natural).map(m=>[m.metadata.cell,...m.getAbsolutePosition().asArray(),m.scaling.y,m.rotation.y]).sort((a,b)=>a[0]-b[0]));
  const wait=()=>p.evaluate(async()=>{const t=lab.frames.length;while(lab.frames.length<t+2)await new Promise(r=>setTimeout(r,80))});
  await wait();
  const forest=await trees();
  assert.ok(forest.some(row=>row[0]===79));
  await tap("建造");
  await tap("建造格線");
  await tap("圍欄 $45");
  await wait();
  assert.ok(await p.evaluate(()=>lab.v.scene.getMeshByName("construction grid")?.isPickable===false));
  await snap("grid");
  for(const i of [78,64,94,80]){
    await point(i);
    assert.equal((await state()).land[i].type,"草地");
    console.log(i,await p.locator("output").innerText());
    await point(i);
    assert.equal((await state()).land[i].type,"圍欄");
    await wait();
    assert.deepEqual(await trees(),forest);
  }
  await point(78);
  assert.match(await p.locator("output").innerText(),/拆除/);
  await point(79);
  assert.match(await p.locator("output").innerText(),/清除/);
  await snap("conflict");
  await point(79);
  assert.equal((await state()).land[79].clearedOak,true);
  await tap("建造");
  await tap("撤銷");
  await wait();
  assert.deepEqual(await trees(),forest);
  await tap("建造");
  await tap("重做");
  await tap("地景");
  await tap("拆除 $10");
  await point(79);
  await point(79);
  const built=await state();
  assert.equal(built.land[79].type,"草地");
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(),built);
  await wait();
  assert.deepEqual(await trees(),forest.filter(a=>a[0]!==79));
  assert.equal(await p.evaluate(()=>!!lab.v.scene.getMeshByName("construction grid")),false);
  await snap("restored");
  await p.setViewportSize({width:390,height:844});
  await tap("地景");
  await tap("升高 $10");
  await wait();
  await snap("portrait");
  assert.deepEqual(errors,[]);
  console.log("PASS",forest.length);
} catch(e){console.error(e);process.exitCode=1} finally {await browser.close()}
