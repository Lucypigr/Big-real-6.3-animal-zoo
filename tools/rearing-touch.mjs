import { edit } from "../src/world.ts";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  p.setDefaultTimeout(90000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  const button = (name) => p.getByRole("button", { name, exact: true });
  const tap = async (name) => {
    console.log(name);
    await button(name).tap();
  };
  const state = () => p.evaluate(() => lab.world());
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  await tap("暫停");
  await tap("存檔");
  const swamp = process.env.SWAMP === "1";
  const water = swamp || process.env.WATER === "1";
  const move = process.env.MOVE === "1";
  const species = swamp
    ? "澳洲淡水鱷"
    : water
      ? "黑鳶"
      : move
        ? "甲龍"
        : "南非劍羚";
  const confirm = swamp
    ? "建 F9 飲水池 $80"
    : water
      ? "建 F10 飲水池 $80"
      : move
        ? "拆 E9 建 H11 $100"
        : "建 G11 食臺 $90";
  const tile = swamp ? 125 : water ? 140 : move ? 157 : 156;
  await tap(species + "園");
  if (swamp) {
    const park = await state();
    assert.equal(edit(park, 83, "拆除"), "");
    await p.evaluate((w) => {
      Object.assign(lab.world(), w);
    }, park);
  }
  await tap("營運");
  await tap("繁育與家譜");
  const reverse = process.env.REVERSE === "1";
  await tap(species + (reverse ? " 2 · 雄 · 成年" : " 1 · 雌 · 成年"));
  const start = await state();
  const preview = reverse ? "與 雌 1 試算至成年" : "與 雄 2 試算至成年";
  await tap(preview);
  await tap("返回繁育");
  assert.deepEqual(await state(), start);
  await tap(preview);
  const section = p.locator("section");
  await p.getByText(/已模擬至成年/).waitFor();
  const text = await section.innerText();
  console.log(text);
  assert.match(text, water ? /飲水路線/ : /仍有存糧/);
  assert.match(
    text,
    swamp
      ? /最低健康 98\.0/
      : water
        ? /最低健康 98.4/
        : move
          ? /最低健康 97.5/
          : /最低健康 29.9/,
  );
  assert.deepEqual(await state(), start);
  await p.screenshot({
    path: swamp
      ? "/tmp/swamp132.jpg"
      : water
        ? "/tmp/rearing275.jpg"
        : move
          ? "/tmp/rearing274.jpg"
          : "/tmp/rearing273.jpg",
  });
  if (process.env.BUILD || move || water) {
    await tap(
      water ? "比較增設飲水池" : move ? "比較移設食臺" : "比較增設食臺",
    );
    await button(confirm).waitFor();
    assert.match(
      await section.innerText(),
      swamp
        ? /98\.0 → 100\.0/
        : water
          ? /98.4 → 100.0/
          : move
            ? /97.5 → 100.0/
            : /29.9 → 100.0/,
    );
    assert.deepEqual(await state(), start);
    await p.screenshot({
      path: swamp
        ? "/tmp/swamp-build132.jpg"
        : water
          ? "/tmp/build275.jpg"
          : move
            ? "/tmp/build274.jpg"
            : "/tmp/build273.jpg",
    });
    await tap(confirm);
    const after = await state();
    assert.equal(after.cash, start.cash - (water ? 80 : move ? 100 : 90));
    assert.equal(after.land[tile].type, water ? "池塘" : "食臺");
    if (move) assert.equal(after.land[124].type, "草地");
    assert.ok(!after.animals[0].brood);
    await tap(preview);
    await p.getByText(/已模擬至成年/).waitFor();
    assert.match(await section.innerText(), /最低健康 100.0/);
    await tap("確認配對");
    assert.equal((await state()).animals[0].brood.sire, 2);
    await tap("追蹤個體");
    await tap("存檔");
    await tap("存入甲");
    await tap("空地新園");
    await tap("存檔");
    await tap("載入甲");
    const loaded = await state();
    assert.equal(loaded.animals[0].brood.sire, 2);
    assert.equal(loaded.cash, after.cash);
    assert.equal(loaded.land[tile].type, water ? "池塘" : "食臺");
  } else {
    await tap("確認配對");
    assert.equal((await state()).animals[0].brood.sire, 2);
    await tap("取消配對");
    assert.deepEqual(await state(), start);
    await tap(preview);
    await tap("繼續");
    await p.waitForFunction(() => lab.world().time > 0);
    await tap("暫停");
    assert.ok(!(await state()).animals[0].brood);
    assert.equal(await button("確認配對").count(), 0);
  }
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await browser.close();
}
