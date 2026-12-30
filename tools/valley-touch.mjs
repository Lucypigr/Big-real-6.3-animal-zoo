import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/brush-stills";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
let page;
try {
  const p = (page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  }));
  const errors = [];
  p.on("dialog", (d) => d.accept());
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(30000);
  p.on("console", (m) => {
    if(m.text()==="教學寫入一般存檔")errors.push(m.text());
    if (m.text().startsWith("save-audit")) console.log(m.text());
  });
  await p.addInitScript(() => {
    const save = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, val) {
      if (k.startsWith("biosphere.1.")) {
        console.log(
          "save-audit",
          k,
          document.body.classList.contains("learning"),
          JSON.parse(val).world.time,
        );
        if (document.body.classList.contains("learning"))
          console.error("教學寫入一般存檔");
      }
      return save.call(this, k, val);
    };
  });
  if(process.env.AUTOSAVE)await p.clock.install();
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  const ready = () => p.waitForFunction(() => window.lab?.frames.length > 2);
  await ready();
  const by = (name) => p.getByRole("button", { name, exact: true });
  const tap = async (name) => {
    console.log(String(name));
    await by(name).tap({ timeout: 30000 });
  };
  const state = () => p.evaluate(() => lab.world()),
    snap = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  const park = () =>
    p.evaluate(() =>
      Object.fromEntries(
        Object.entries(localStorage).filter(([k]) => !k.includes("valley")),
      ),
    );
  const act = async (...names) => {
    for (const n of names) await tap(n);
  };
  const next = async (n) => {
    await snap("ch" + n);
    fs.writeFileSync(
      out + "/ch" + n + ".json",
      await p.evaluate(() => localStorage.getItem("biosphere.valley.v1")),
    );
    await tap("下一章");
    assert.equal(
      await p.locator("#valley").getAttribute("data-chapter"),
      String(n + 1),
    );
  };
  const point = async (i, count = 1) => {
    await p.waitForTimeout(350);
    const [x, y] = await p.evaluate((i) => {
      let v = lab.v,
        a = v.position(i);
      const r = a.constructor.Project(
        a,
        v.cam.getWorldMatrix().constructor.Identity(),
        v.scene.getTransformMatrix(),
        v.cam.viewport.toGlobal(innerWidth, innerHeight),
      );
      return [r.x, r.y];
    }, i);
    console.log(i, x, y);
    for (let j = 0; j < count; j++) await p.touchscreen.tap(x, y);
  };
  const go = async (chapter, step) => {
    await tap("繼續");
    await p.waitForFunction(
      ([n, s]) => {
        const a = document.getElementById("valley");
        return a.dataset.chapter == n && a.dataset.step == s;
      },
      [chapter, step],
      { timeout: 300000 },
    );
  };
  await act("暫停", "更多", "存檔", "存入甲");
  const before = await state(),
    slots = await park();
  const entry = "沉浸式新手教學（測試版）";
  await act("更多",entry, (await by("繼續教學").count()) ? "重新開始" : "開始教學");
  if (!process.env.RECOVERY) {
    await snap("intro");
    await act("放大", "全園", "追蹤");
    await next(1);
    await act("營運","員工與後勤","補給通道檢查", "營運","員工與後勤","跟拍補給員");
    await next(2);
    await act("動物","福利巡查", "動物","動物清單", "赤狐 1");
    await next(3);
    await act("營運","員工與後勤","補給排程", "動物","餵食與治療", /^補料 \$/);
    await point(83);
    await next(4);
    await act("建造","地景", "建造格線", "升高 $10");
    await snap("plot");
    await point(151, 2);
    await act("建造","地景", "林木 $55");
    await point(152, 2);
    await act("建造","道路與圍欄","圍欄 $45");
    await point(105, 2);
    await next(5);
    await act("交接本", "返回原園區");
    assert.deepEqual(await state(), before);
    assert.deepEqual(await park(), slots);
    await act("更多", entry, "繼續教學");
    await act(
      "1×",
      "2×",
      "研究","圖鑑與研究",
      "設置研究站 $260",
      "北極狐圖鑑",
      "救援 $65",
    );
    await go(6, 2);
    await tap("檢疫 $40");
    await go(6, 3);
    await tap("專員護送");
    await point(92);
    await go(6, 4);
    await next(6);
    await act("動物","獸醫巡診", "聘請獸醫 $120");
    await go(7, 2);
    await act("病歷", "返回值班", "藥箱整備", "排休返站");
    await go(7, 4);
    await act("補 3 份藥 $60", "開始值班");
    await next(7);
    await act("營運", "開園");
    await go(8, 1);
    await act("遊客與服務","茶屋調度");
    await go(8, 2);
    await next(8);
    await act(
      "營運","財務與策略","帳本與貸款",
      "營運","員工與後勤","員工班表",
      "排班 · 補給員",
      "早班",
      "全天",
      "營運","環境與設施","水電管網",
      "建造",
      "道路與圍欄","步道 $20",
    );
    await point(56);
    await next(9);
    await act(
      "動物","繁育與家譜",
      /^赤狐 1 ·/,
      "選育分析",
      "收起分析",
      "與 雄 2 配對",
    );
    await go(10, 3);
    await next(10);
    await act("研究","圖鑑與研究", "補充 5 份 $75", "異齒龍圖鑑");
    for (const [i, n] of [
      "發掘 $80",
      "考證 $60",
      "培育 $125",
      "檢疫 $40",
    ].entries()) {
      await tap(n);
      await go(11, i + 2);
    }
    await tap("轉送保護區");
    await next(11);
    await act("營運", "安全中心", "聘請保全 $90");
    if ((await p.locator("#valley").getAttribute("data-step")) === "1")
      await go(12, 2);
    await act("封園演練", "確認演練");
    await go(12, 4);
    await snap("completed");
    await tap("返回原園區");
    assert.deepEqual(await state(), before);
    assert.deepEqual(await park(), slots);
    console.log("PASS 12");
  } else {
    await act("交接本", "返回原園區");
    assert.deepEqual(await state(), before);
    assert.deepEqual(await park(), slots);
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await act("更多", entry);
  if(process.env.AUTOSAVE)await p.clock.fastForward(61000);
  const restartSlots = await park();
  if(process.env.AUTOSAVE)assert.ok(restartSlots["biosphere.1.自動"]);
  for (const k in restartSlots)
    if (k.startsWith("biosphere.1.") && slots[k] !== restartSlots[k]) {
      assert.match(k, /自動/);
      assert.deepEqual(JSON.parse(restartSlots[k]).world, before);
    }
  await act("重新開始", "放大", "交接本", "重看對話", "回交接本", "重試本章");
  assert.equal(await p.locator("#valley").getAttribute("data-step"), "0");
  await snap("portrait");
  if(process.env.AUTOSAVE)await p.clock.fastForward(61000);
  await act("交接本", "跳過本章", "交接本", "儲存教學");
  assert.deepEqual(await park(), restartSlots);
  await p.reload();
  await ready();
  assert.deepEqual(await state(), before);
  assert.deepEqual(await park(), restartSlots);
  await act("更多", entry, "繼續教學");
  assert.equal(await p.locator("#valley").getAttribute("data-chapter"), "2");
  await act("交接本", "返回原園區");
  assert.deepEqual(await state(), before);
  assert.deepEqual(await park(), restartSlots);
  assert.deepEqual(errors, []);
  console.log("PASS recovery");
} catch (e) {
  console.error(String(e).slice(0, 550));
  if (page) {
    console.log(
      await page.evaluate(() => [
        document.querySelector("#valley")?.innerText,
        document.querySelector("section")?.innerText.slice(0, 260),
        document.querySelector("output")?.innerText,
        window.lab?.world().time,
      ]),
    );
    await page.screenshot({ path: out + "/failed.jpg" });
  }
  process.exitCode = 1;
} finally {
  await browser.close();
}
