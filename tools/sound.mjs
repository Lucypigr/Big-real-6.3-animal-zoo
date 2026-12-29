import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/era-sound";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(90000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  await p.addInitScript(() => {
    const connect = AudioNode.prototype.connect,
      start = AudioBufferSourceNode.prototype.start;
    window.starts = 0;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (!this.loop) window.starts++;
      return start.apply(this, args);
    };
    AudioNode.prototype.connect = function (dest, ...args) {
      if (dest === this.context.destination) {
        const context = this.context,
          an = context.createAnalyser(),
          sink = context.createMediaStreamDestination();
        an.fftSize = 8192;
        connect.call(this, an);
        connect.call(this, sink);
        const rec = new MediaRecorder(sink.stream);
        const chunks = [];
        rec.ondataavailable = (e) => chunks.push(e.data);
        rec.start();
        window.mix = { context, an, rec, chunks };
      }
      return connect.call(this, dest, ...args);
    };
  });
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  await tap("暫停");
  await tap("營運");
  assert.equal(await p.evaluate(() => !!window.mix), false);
  await tap("環境音");
  await p.waitForFunction(() => window.mix?.context.state === "running");
  const energy = async () => {
    await p.waitForTimeout(1200);
    return p.evaluate(() => {
      const a = new Float32Array(mix.an.fftSize);
      mix.an.getFloatTimeDomainData(a);
      return {
        rms: Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length),
        treble: Math.sqrt(
          a.reduce((s, x, i) => s + (x - (a[i - 1] ?? x)) ** 2, 0) / a.length,
        ),
      };
    });
  };
  const wind = await energy();
  assert.ok(wind.rms > 0.001);
  await tap("陣雨");
  const rain = await energy();
  assert.ok(rain.treble > wind.treble * 1.4);
  const slider = p.getByRole("slider", { name: "音效音量" });
  const r = await slider.boundingBox();
  await p.touchscreen.tap(r.x + 1, r.y + r.height / 2);
  assert.equal(await slider.inputValue(), "0");
  const mute = await energy();
  assert.ok(mute.rms < 0.00001);
  await p.touchscreen.tap(r.x + r.width - 2, r.y + r.height / 2);
  assert.equal(await slider.inputValue(), "100");
  await p.screenshot({ path: out + "/mix.jpg" });
  await tap("陣雨");
  await tap("追蹤");
  await tap("1×");
  await tap("2×");
  await tap("繼續");
  await p.waitForFunction(() => starts >= 3);
  await tap("暫停");
  await p.waitForTimeout(750);
  const count = await p.evaluate(() => starts);
  await p.waitForTimeout(500);
  assert.equal(await p.evaluate(() => starts), count);
  const bytes = await p.evaluate(async () => {
    await new Promise((resolve) => {
      mix.rec.onstop = resolve;
      mix.rec.stop();
    });
    return Array.from(new Uint8Array(await new Blob(mix.chunks).arrayBuffer()));
  });
  fs.writeFileSync(out + "/mix.webm", Buffer.from(bytes));
  await tap("營運");
  await tap("環境音");
  await p.waitForFunction(() => mix.context.state === "suspended");
  assert.equal(await slider.isVisible(), false);
  await tap("環境音");
  await p.waitForFunction(() => mix.context.state === "running");
  assert.equal(await slider.inputValue(), "100");
  assert.deepEqual(errors, []);
  console.log({ wind, rain, mute, count, bytes: bytes.length });
} finally {
  await b.close();
}
