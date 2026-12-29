import { recallBoat } from "../src/boat.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { decode } from "../src/archive.ts";
import { tick, fresh, type World } from "../src/world.ts";
import { cruisePark } from "../src/riverPark.ts";
import { layLine, operate } from "../src/transport.ts";
import { buildCable, switchCable } from "../src/cable.ts";
import { sound, switchStudy, validSound, hear } from "../src/crowdNoise.ts";
import { survey } from "../src/survey.ts";
import parks from "../src/estate.json" with { type: "json" };
const load = (world: unknown) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function until(w: World, f: () => boolean) {
  for (let i = 0; i < 500 && !f(); i++) tick(w);
  assert.ok(f());
}
test("交通噪音跟隨船身，無法以安靜告示消除，靠岸後靜音", () => {
  const w = cruisePark(fresh()).world!;
  w.open = true;
  until(w, () => w.boat?.line?.elapsed === 29);
  const off = sound(w);
  assert.equal(off.traffic.size, 0);
  w.quiet!.traffic = true;
  const on = sound(w);
  assert.equal(on.traffic.get(35)?.name, "觀光船");
  assert.ok(on.index[35] > off.index[35]);
  assert.deepEqual(load(w), w);
  const cell = survey(w, "噪音").find((v) => v.p === 35)!;
  assert.match(cell.detail, /觀光船/);
  assert.equal(cell.emitter, undefined);
  const sample = structuredClone(w);
  sample.guests = [];
  sample.animals[0].p = 50;
  hear(sample);
  assert.ok(sample.animals[0].tension);
  assert.deepEqual(sample.quiet?.recent?.at(-1), w.quiet?.recent?.at(-1));
  recallBoat(w);
  until(w, () => !w.boat?.line?.elapsed);
  assert.equal(sound(w).traffic.size, 0);
  Object.assign(w.quiet!, { traffic: 1 });
  assert.equal(validSound(w), false);
});
test("接駁車沿線移動與纜車兩端驅動站", () => {
  for (const car of [true, false]) {
    const w = load(parks[0]);
    switchStudy(w);
    w.quiet!.traffic = true;
    assert.equal(car ? layLine(w, 187, 22) : buildCable(w, 22, 187), "");
    assert.equal(car ? operate(w) : switchCable(w), "");
    until(w, () =>
      car ? w.transport?.line?.at === 12 : w.cable?.line?.mode === "運行",
    );
    assert.deepEqual([...sound(w).traffic.keys()], car ? [52] : [22, 187]);
  }
});
