import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT;
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await b.newPage({
  viewport: { width: 844, height: 390 },
  hasTouch: true,
  isMobile: true,
});
const errors = [];
p.on("pageerror", (e) => {
  errors.push(e.message);
  console.error(e.stack?.slice(0, 300));
});
p.on("dialog", (d) => d.accept());
p.setDefaultTimeout(30000);
const tap = async (...names) => {
  for (const name of names) {
    console.log(name);
    await p.getByRole("button", { name, exact: true }).tap();
  }
};
const shot = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
const title = () => p.locator("#heading").textContent();
const settle = () =>
  p.evaluate(async () => {
    for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame);
  });
const hit = async (kind, id) => {
  const [x, y] = await p.evaluate(
    ([kind, id]) => {
      const { v } = lab;
      const actor = v.scene.transformNodes.find(
        (n) => n.name === "actor" && n.metadata?.id === id && n.isEnabled(),
      );
      const a = kind === "actor" ? actor.position.clone() : v.position(id);
      a.y += kind === "actor" ? (id < 0 ? 0.7 : 0.26) : 0.65;
      const s = a.constructor.Project(
        a,
        v.cam.getWorldMatrix().constructor.Identity(),
        v.scene.getTransformMatrix(),
        v.cam.viewport.toGlobal(innerWidth, innerHeight),
      );
      return [s.x, s.y];
    },
    [kind, id],
  );
  console.log(kind, id, x, y);
  await p.touchscreen.tap(x, y);
};
try {
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  await tap("暫停", "更多", "示範園區", "雙谷大園", "全園");
  const panel = () => tap("營運", "園區交通", "遊園接駁");
  await panel();
  await tap("停駛", "候車亭", "增建 · A站 (10，3)");
  await settle();
  await shot("pick");
  await hit("tile", 24);
  await settle();
  await shot("plan");
  const bay = () => p.evaluate(() => lab.world().land[39].rear);
  assert.equal(await bay(), 24);
  await tap("發車", "跟拍接駁車");
  await settle();
  await shot("bay");
  await tap("更多", "存檔", "存入甲", "載入甲");
  assert.equal(await bay(), 24);
  await panel();
  await tap("停駛", "候車亭", "拆亭 · A站 (10，2)");
  assert.equal(await bay(), undefined);
  assert.deepEqual(errors, []);
  console.log("PASS bay");
} finally {
  await b.close();
}
