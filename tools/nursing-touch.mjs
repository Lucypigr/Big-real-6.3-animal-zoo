import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/nursing";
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
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(90000);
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
  // Run normal simulation ticks outside the renderer to skip waiting on SwiftShader.
  const advance = async (f) => {
    const w = await state();
    for (let n = 0; n < 5000 && !f(w); n++) tick(w);
    assert.ok(f(w), JSON.stringify(w.docent));
    await p.evaluate((s) => {
      const start = lab.frames.length;
      Object.assign(lab.world(), s);
      window.waitFrame = start + 3;
    }, w);
    await p.waitForFunction(() => lab.frames.length >= window.waitFrame);
    return w;
  };
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  await tap("暫停");
  await tap("更多");await tap("示範園區");
  const species = process.env.POD ? "黑白海豚" : "赤狐";
  await tap(process.env.POD ? species+"池" : "赤狐園");
  const family = async () => {
    await tap("動物");
    await tap("繁育與家譜");
  };
  await family();
  const rounds=process.argv.includes("--rounds");
  if(rounds){
    await tap("母幼巡查");
    assert.match(await p.locator("section").innerText(),/目前沒有/);
  }
  await tap("啟用母乳照護");
  if(rounds)await tap("返回家譜");
  assert.ok((await state()).nursing);
  await tap(species+" 1 · 雌 · 成年");
  if (process.env.POD) {
    await tap("試算擴池 1 格 · $80");
    await tap("確認擴池 $80");
  }
  await tap("與 雄 2 配對");
  if(rounds){
    const near=await advance(w=>{
      const c=w.animals.find(a=>a.parents);
      if(!c||c.contact?.peer!==1||w.time-c.contact.since!==8)return false;
      const next=structuredClone(w);
      tick(next);
      return next.animals.find(a=>a.parents)?.journal?.at(-1)?.kind==="接受哺乳";
    });
    await tap("更多");await tap("存檔");
    await tap("存入甲");
    await tap("載入甲");
    await family();
    await tap("母幼巡查");
    await tap(new RegExp(species+" 幼體 #"));
    assert.match(await p.locator("section").innerText(),/母幼接觸 0.9/);
    assert.deepEqual(await state(),near);
    await shot("before");
  }
  const fed = await advance(
    (w) => w.animals.find(a=>a.parents)?.journal?.at(-1)?.kind === "接受哺乳",
  );
  await tap("更多");await tap("存檔");
  await tap("存入甲");
  await tap("載入甲");
  assert.deepEqual(await state(), fed);
  await family();
  if(rounds){
    await tap("母幼巡查");
    await tap(new RegExp(species+" 幼體 #"));
    assert.match(await p.locator("section").innerText(),/本次已哺乳 · 轉移 15 點營養/);
    await shot("after");
    await tap("追蹤母幼");
    await p.waitForFunction(()=>lab.v.scene.isReady());
    await shot("tracking");
    await family();
    await tap("母幼巡查");
    await tap(new RegExp(species+" 幼體 #"));
    await tap("幼體巡診");
    await tap("聘請獸醫 $120");
    const id=fed.animals.find(a=>a.parents).id;
    assert.match(await p.locator("section").innerText(),new RegExp(species+" #"+id));
    await tap("預約巡診");
    assert.deepEqual((await state()).vet.orders,[id]);
    await tap("取消預約");
    assert.deepEqual((await state()).vet.orders,[]);
    await tap("預約巡診");
    assert.deepEqual((await state()).vet.orders,[id]);
    await shot("clinic");
    await family();
    await tap("母幼巡查");
    await tap(new RegExp(species+" 幼體 #"));
    await tap("母幼一起預約巡診");
    assert.deepEqual((await state()).vet.orders,[id,1]);
    await tap("母幼一起預約巡診");
    assert.match(await p.locator("section").innerText(),/母幼皆已安排巡診/);
    await shot("booked");
    await tap("更多");await tap("存檔");await tap("存入乙");await tap("載入乙");
    assert.deepEqual((await state()).vet.orders,[id,1]);
    await tap("更多");await tap("存檔");
    await tap("載入甲");
    assert.deepEqual(await state(),fed);
    await family();
  }
  await tap(new RegExp("^"+species+" " + fed.animals.find(a=>a.parents).id + " ·"));
  const milk = p.getByRole("button", { name: /近期哺乳/ });
  assert.match(await milk.innerText(), /接受母獸 1 哺乳/);
  await milk.scrollIntoViewIfNeeded();
  await shot("journal");
  await milk.tap();
  await p.waitForFunction(() => lab.v.scene.isReady());
  await shot("pair");
  if (process.env.POD) {
    for (const dt of [5, 13, 21, 28]) {
      await advance(w=>w.time >= fed.time+dt);
      await shot("pair"+dt);
    }
  }
  assert.deepEqual(errors, []);
  console.log("PASS", fed.time);
} finally {
  await b.close();
}
