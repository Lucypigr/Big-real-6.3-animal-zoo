import { test } from "node:test";
import assert from "node:assert/strict";
import { decode } from "../src/archive.ts";
import { tick, type World } from "../src/world.ts";
import { alarm, startWatch } from "../src/safety.ts";
import { drill, weatherHold } from "../src/hazards.ts";
import { buildCable, switchCable } from "../src/cable.ts";
import { layLine, operate } from "../src/transport.ts";
import {
  drive,
  travelPhase,
  lineOf,
  moving,
  demand,
  parked,
  type Vehicle,
} from "../src/drive.ts";
import parks from "../src/estate.json" with { type: "json" };

const load = (w: unknown) =>
  decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
function advance(w: World, ok: () => boolean, max = 450) {
  for (let i = 0; i < max && !ok(); i++) tick(w);
  assert.ok(ok());
}
function ready(kind: Vehicle) {
  const w = load(parks[0]),
    bus = kind === "接駁";
  assert.equal((bus ? layLine : buildCable)(w, 22, 187), "");
  assert.ok(drive(w, kind, "手動"));
  assert.equal((bus ? operate : switchCable)(w), "");
  assert.ok(drive(w, kind, "放行"));
  assert.equal(drive(w, kind, "手動"), "");
  const l = lineOf(w, kind)!;
  assert.ok(drive(w, kind, "放行"));
  advance(w, () => l.queue[0].length > 0);
  return { w, l };
}
for (const kind of ["接駁", "纜車"] as const) {
  test(
    kind +
      " waits beyond dwell, releases once, reloads halfway and bills at destination",
    () => {
      const { w, l } = ready(kind);
      const t = (kind === "接駁" ? w.transport : w.cable)!;
      const rider = w.guests.find((g) => g.id === l.queue[0][0].id)!,
        budget = rider.budget;
      for (let i = 0; i < l.dwell + 5; i++) tick(w);
      assert.ok(parked(l));
      assert.equal(l.wear, 0);
      assert.equal(drive(w, kind, "慢行"), "");
      assert.equal(drive(w, kind, "放行"), "");
      assert.ok(drive(w, kind, "放行"));
      assert.deepEqual(load(w), w);
      tick(w);
      assert.ok(moving(l));
      assert.equal(l.driver?.permit, undefined);
      assert.ok(drive(w, kind, "放行"));
      assert.equal(l.wear, 1);
      assert.equal(t.income, 0);
      const progress = () => ("track" in l ? l.at : l.elapsed);
      tick(w);
      assert.equal(progress(), 0);
      assert.equal(travelPhase(l, 0), 0.5);
      assert.equal(travelPhase(l, 0.5, true), 0.5);
      const clone = load(w);
      for (let i = 0; i < 15; i++) {
        tick(w);
        tick(clone);
      }
      assert.deepEqual(load(w), load(clone));
      assert.equal(progress(), 8);
      assert.equal(rider.budget, budget);
      assert.equal(drive(w, kind, "標準"), "");
      tick(w);
      assert.equal(progress(), 9);
      advance(w, () => parked(l));
      assert.equal(rider.budget, budget - l.fare);
      assert.equal(t.income, t.completed * l.fare);
      assert.equal(l.wear, 1);
      assert.equal(drive(w, kind, "自動"), "");
      assert.equal(l.driver, undefined);
      assert.deepEqual(load(w), w);
    },
  );
  test(
    kind +
      " no-show driver loses queued customers; permit cannot survive safety or insolvency",
    () => {
      const { w, l } = ready(kind);
      const first = l.queue[0][0].id;
      advance(w, () => !l.queue[0].some((q) => q.id === first), 125);
      assert.equal(l.wear, 0);
      const r = ready(kind);
      advance(r.w, () => r.l.wait <= 1); // Drain the minimum dwell before simulating insolvency at dispatch.
      assert.equal(drive(r.w, kind, "放行"), "");
      r.w.cash = 0;
      advance(r.w, () => r.l.mode === "欠費", 30);
      assert.equal(r.l.driver, undefined);
      assert.equal(demand(r.l), 0);
      assert.ok(drive(r.w, kind, "手動"));
      const b = ready(kind);
      assert.equal(drive(b.w, kind, "放行"), "");
      assert.equal(startWatch(b.w), "");
      assert.equal(alarm(b.w), "");
      assert.equal(b.l.driver, undefined);
      assert.ok(drive(b.w, kind, "手動"));
      load(b.w);
    },
  );
  test(
    kind + " wind abort cancels the manual clock, no fare on interrupted trip",
    () => {
      const { w, l } = ready(kind);
      drive(w, kind, "慢行");
      drive(w, kind, "放行");
      advance(w, () => moving(l));
      drill(w);
      advance(w, () => weatherHold(w));
      assert.equal(l.driver, undefined);
      assert.ok(drive(w, kind, "手動"));
      advance(w, () => l.mode !== "折返");
      assert.equal((w.cable ?? w.transport)!.income, 0);
      load(w);
    },
  );
  test(
    kind +
      " rejects corrupt half clock, invalid speed, stale permit and repairs required",
    () => {
      const { w, l } = ready(kind);
      l.driver!.half = true;
      assert.throws(() => load(w));
      delete l.driver!.half;
      Object.assign(l.driver!, { slow: 1 });
      assert.throws(() => load(w));
      l.driver!.slow = false;
      drive(w, kind, "放行");
      advance(w, () => moving(l));
      l.driver!.permit = true;
      assert.throws(() => load(w));
      delete l.driver!.permit;
      l.wear = kind === "接駁" ? 24 : 18;
      advance(w, () => l.mode === "待修");
      assert.equal(l.driver, undefined);
      assert.ok(drive(w, kind, "手動"));
    },
  );
}
