import percids from "../src/percids.json" with { type: "json" };
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import profiles from "../src/salmonids.json" with { type: "json" };
const out = process.env.OUT || "/tmp/school-touch";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const portrait = { width: 390, height: 844 },
    landscape = { width: 844, height: 390 };
  const page = await browser.newPage({
    viewport: portrait,
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  page.on("dialog", (d) => d.accept());
  page.setDefaultTimeout(90000);
  const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
  await page.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await page.waitForFunction(
    () => window.lab?.frames.length > 4 && !document.querySelector("#arrival"),
  );
  await tap("暫停");
  for (const [name, { asset }] of Object.entries({
    ...profiles,
    ...percids.species,
    錦鯉: { asset: "koi" },
  })) {
    if (process.env.ONLY && !process.env.ONLY.split(",").includes(asset))
      continue;
    console.log("select", name);
    await tap("存檔");
    await tap("示範園含幼體");
    await tap(name + "池");

    await tap("營運");
    await tap("動物清單");
    if (process.env.SHOAL === "1") {
      await tap("同伴關係");
      await tap("啟用群體帶隊");
      const info = page.getByText(/群游已啟用 · 四格水路內 2 尾同伴/);
      await info.scrollIntoViewIfNeeded();
      await page.screenshot({ path: out + "/" + asset + "-group.jpg" });
      await tap("停止群體帶隊");
      assert.ok(!(await page.evaluate(() => lab.world())).society.herds);
      await tap("啟用群體帶隊");
      await tap("返回動物清單");
    }
    const before = await page.evaluate(() => lab.world());
    await tap(name + " 1");
    const bank = () =>
      page.evaluate(() => {
        const mesh = lab.v.scene.getMeshByName("gravel bank");
        return mesh.getVerticesData("color").reduce((s, v) => s + v, 0);
      });
    const normal = await bank();
    await tap("魚群同框");
    const focused = await bank();
    if (process.env.OPTICS === "1") assert.ok(focused > normal);
    const check = async (suffix) => {
      await page.waitForFunction(
        () =>
          lab.v.school.length === 3 &&
          lab.v.scene.isReady() &&
          document.querySelectorAll(".fish-tag").length === 3 &&
          document.querySelector("output").textContent.includes("3 尾同框"),
      );
      const points = await page.evaluate(() =>
        [...document.querySelectorAll(".fish-tag")].map((n) => {
          const { x, y } = n.getBoundingClientRect();
          return [
            n.textContent,
            Math.round(x),
            Math.round(y),
            document.elementFromPoint(x + 22, y + 22) === n,
          ];
        }),
      );
      console.log(asset, suffix, points);
      const projected = await page.evaluate(() =>
        lab.v.schoolPoints(innerWidth, innerHeight),
      );
      fs.writeFileSync(
        out + "/" + asset + suffix + ".json",
        JSON.stringify(projected),
      );
      assert.equal(projected.length, 3);
      await page.screenshot({ path: out + "/" + asset + suffix + ".jpg" });
      assert.ok(points.every((p) => p[3]));
    };
    if (page.viewportSize().width === portrait.width) {
      await check("-portrait");
      await page.setViewportSize(landscape);
      await page.waitForFunction(
        () => lab.v.engine.getAspectRatio(lab.v.cam) > 1,
      );
    }
    await check("-wide");
    if (process.env.RIM === "1") {
      const rims = (count) =>
        page.waitForFunction(
          (n) => lab.v.scene.meshes.filter((m) => m.renderOutline).length === n,
          count,
        );
      await rims(3);
      await tap("描邊");
      await rims(0);
      await page.screenshot({ path: out + "/" + asset + "-bare.jpg" });
      await tap("描邊");
      await rims(3);
      await page.screenshot({ path: out + "/" + asset + "-rim.jpg" });
    }
    assert.deepEqual(await page.evaluate(() => lab.world()), before);
    await tap("繼續");
    await page.waitForFunction(() => lab.world().time >= 12);
    await tap("暫停");
    await check("-swim");
    await tap("追蹤魚隻 2");
    await page.waitForFunction(
      (name) =>
        !lab.v.school.length &&
        !document.querySelector(".fish-tag") &&
        document.querySelector("output").textContent.includes(name + " 2 ·"),
      name,
    );
    await page.waitForFunction(
      () => lab.v.scene.isReady() && lab.v.cam.radius < 3,
    );
    await page.screenshot({ path: out + "/" + asset + "-single.jpg" });
    if (process.env.RIM === "1") {
      assert.equal(
        await page.evaluate(
          () => lab.v.scene.meshes.filter((m) => m.renderOutline).length,
        ),
        0,
      );
      assert.equal(await page.getByRole("button", { name: "描邊" }).count(), 0);
    }
    if (process.env.RETURN === "1") {
      assert.ok(Math.abs((await bank()) - normal) < 0.001);
      await tap("同框");
      await check("-back");
      assert.ok(Math.abs((await bank()) - focused) < 0.001);
      assert.equal(await page.evaluate(() => lab.v.following), 2);
    }
    await tap("全園");
  }
  if (process.env.CHANNEL === "1") {
    const { fresh, edit } = await import("../src/world.ts");
    const { quoteBrush } = await import("../src/brush.ts");
    const w = quoteBrush(fresh(), {
      a: 79,
      b: 85,
      bend: 172,
      level: 0,
      stroke: "蓄水",
      shape: "曲線",
    }).world;
    for (const p of [78, 86]) assert.equal(edit(w, p, "食臺"), "");
    for (const p of [95, 127, 99]) assert.equal(edit(w, p, "錦鯉"), "");
    await page.setViewportSize(portrait);
    await tap("存檔");
    await tap("空地新園");
    await page.evaluate((w) => Object.assign(lab.world(), w), w);
    await tap("營運");
    await tap("動物清單");
    await tap("同伴關係");
    await tap("啟用群體帶隊");
    await page.getByText(/無法取食 #2/).scrollIntoViewIfNeeded();
    assert.ok(!(await page.getByText(/由健康成體/).isVisible()));
    await page.screenshot({ path: out + "/channel.jpg" });
  }
  assert.deepEqual(errors, []);
  console.log("passed");
} finally {
  await browser.close();
}
