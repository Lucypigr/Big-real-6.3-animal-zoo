import { chromium } from "playwright";
import assert from "node:assert/strict";
const species = process.env.SPECIES || "白腹海鵰";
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
    console.log(e.message);
    errors.push(e.message);
  });
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(65000);
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 4);
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  await tap("暫停");
  await tap("存檔");
  await tap("示範園含幼體");
  await tap(
    { 異齒龍: "二疊紀園", 普氏野馬: "草原試養園", 灣鱷: "示範園" }[species] ??
      species + "園",
  );
  const initial = await p.evaluate(() => lab.world());
  assert.equal(initial.animals[0].rearedSince, 0);
  assert.equal(initial.animals[1].rearedSince, undefined);
  await tap("營運");
  await tap("動物清單");
  await tap(species + " 1");
  await p.waitForFunction(() =>
    document.querySelector("#needs")?.textContent.includes("幼年"),
  );
  assert.equal(await p.locator("#maturity").isVisible(), true);
  await tap(species + " 2");
  await p.waitForFunction(
    () =>
      document.querySelector("#needs")?.textContent.includes("成年") &&
      document.querySelector("#maturity").hidden,
  );
  await tap(species + " 1");
  await p.waitForFunction(() =>
    document.querySelector("#needs")?.textContent.includes("幼年"),
  );
  await p.waitForFunction(() =>
    lab.v.cam.targetScreenOffset.y > 0 && lab.v.cam.targetScreenOffset.x < 0,
  );
  await p.screenshot({ path: "/tmp/juvenile-portrait.jpg" });
  await tap("雙隻同框");
  await p.waitForFunction(() =>
    document.querySelector("output").textContent.includes("幼年／成年"),
  );
  assert.deepEqual(await p.evaluate(() => lab.world()), initial);
  await p.setViewportSize({ width: 844, height: 390 });
  await p.waitForTimeout(1700);
  await p.waitForFunction(() => lab.v.cam.targetScreenOffset.length() === 0);
  await p.screenshot({ path: "/tmp/juvenile-pair.jpg" });
  if (process.env.GROWTH) {
    // The pair camera keeps focusIndex on the juvenile. Cycle both
    // animals to return to its single-animal tracking camera.
    await tap("追蹤");
    await tap("追蹤");
    await p.waitForFunction(
      (name) =>
        document.querySelector("output").innerText.includes(name + " 1 ·") &&
        document.querySelector("output").innerText.includes("幼年"),
      species,
    );
    await p.waitForFunction(() =>
      lab.v.scene.transformNodes.some(
        (n) =>
          n.name === "actor" &&
          n.metadata.id === 1 &&
          n.metadata.lod === "" &&
          n
            .getChildMeshes()
            .some(
              (m) => m.morphTargetManager?.getTarget(0)?.name === "Juvenile",
            ),
      ),
    );
  }
  await tap("繼續");
  if (process.env.GROWTH) {
    for (let i = 0; i < 6; i++) {
      await p.waitForFunction((t) => lab.world().time >= t, 4 + 6 * i);
      const tick = await p.evaluate(() => lab.world().time);
      await p.screenshot({ path: "/tmp/juvenile-step" + i + ".jpg" });
      console.log("step", i, tick);
    }
    await p.evaluate(() => (lab.frames.length = 0));
    await p.waitForFunction(() => lab.frames.length >= 15);
    console.log(
      await p.evaluate(() => {
        const dt = lab.frames.slice(1).sort((a, b) => a - b);
        return {
          frames: dt.length,
          averageDelta: dt.reduce((a, b) => a + b, 0) / dt.length,
          p95: dt[Math.ceil(0.95 * dt.length) - 1],
          heap: performance.memory.usedJSHeapSize,
        };
      }),
    );
  }
  await p.waitForFunction(() => lab.world().time >= 30);
  await tap("暫停");
  await tap("營運");
  await tap("動物清單");
  await tap(species + " 1");
  await p.waitForFunction(() => document.querySelector("#maturity")?.value > 0);
  console.log(await p.locator("#needs").textContent());
  await p.waitForFunction(() => lab.v.cam.targetScreenOffset.x > 0);
  await p.screenshot({ path: "/tmp/juvenile-panel.jpg" });
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
