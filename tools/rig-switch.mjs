import { chromium } from "playwright";
import assert from "node:assert/strict";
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
  p.setDefaultTimeout(60000);
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  const load = async (name) => {
    await tap("存檔");
    await tap(name);
    console.log(name);
  };
  const models = () => p.evaluate(() => lab.v.residentModels().sort());
  const state = () => p.evaluate(() => lab.world());
  const shot = (name) => p.screenshot({ path: "/tmp/rig-" + name + ".jpg" });
  const waitActors = (count) =>
    p.waitForFunction(
      (count) =>
        lab.v.scene.transformNodes.filter(
          (n) =>
            n.name === "actor" && n.getChildMeshes().some((m) => m.skeleton),
        ).length === count,
      count,
    );
  let tries = 0,
    hold = true;
  const delayed = [];
  await p.route("**/grayling-far.glb*", (r) =>
    ++tries === 1 ? r.fulfill({ status: 404, body: "Missing" }) : r.continue(),
  );
  await p.route("**/kite*.glb*", (r) => {
    if (!hold) return r.continue();
    delayed.push(r);
  });
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(
    () => window.lab?.frames.length > 3 && !document.querySelector("#arrival"),
  );
  await tap("暫停");
  await load("北極茴魚池");
  await p.waitForSelector("#rigNotice:enabled");
  const before = await state();
  assert.equal(tries, 1);
  assert.deepEqual(await models(), []);
  await shot("failed");
  await p.tap("#rigNotice");
  await waitActors(3);
  await p.waitForSelector("#rigNotice", { state: "hidden" });
  assert.equal(tries, 2);
  assert.deepEqual(await state(), before);
  assert.deepEqual(await models(), ["grayling-far"]);
  await tap("追蹤");
  await p.waitForFunction(
    () => lab.v.residentModels().includes("grayling") && lab.v.scene.isReady(),
  );
  await shot("restored");
  await load("黑鳶園");
  await p.waitForSelector("#rigNotice:disabled");
  assert.ok(delayed.length);
  assert.deepEqual(await models(), []);
  await load("空地新園");
  await waitActors(0);
  const done = p.waitForEvent("requestfinished", {
    predicate: (r) => new URL(r.url()).pathname.endsWith("/kite-far.glb"),
  });
  hold = false;
  await Promise.all(delayed.map((r) => r.continue()));
  await done;
  await p.waitForFunction(() => lab.v.scene.isReady());
  await p.waitForTimeout(500);
  assert.deepEqual(await models(), []);
  assert.equal((await state()).animals.length, 0);
  await load("八景園");
  await waitActors(9);
  await p.waitForFunction(
    () =>
      lab.v.residentModels().filter((k) => k.endsWith("-far")).length === 8 &&
      lab.v.scene.isReady(),
  );
  assert.equal((await models()).filter((k) => k.endsWith("-far")).length, 8);
  await shot("estate");
  await load("空地新園");
  await waitActors(0);
  assert.deepEqual(await models(), []);
  await load("北極茴魚池");
  await waitActors(3);
  assert.deepEqual(await state(), before);
  assert.deepEqual(errors, []);
  console.log(
    "PASS failure, retry, late disposal, eight habitats, empty park, same IDs",
    tries,
  );
} finally {
  await b.close();
}
