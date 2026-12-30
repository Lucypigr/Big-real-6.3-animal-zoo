import { pondPlan } from "../src/pondPlan.ts";
import { isCetacean } from "../src/cetaceans.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, edit, tick, fresh, N, toolCost, type World } from "../src/world.ts";
import { offspring } from "../src/traits.ts";
import {
  pelagic,
  surfaceTicks,
  type AirBreather,
} from "../src/ichthyosaurs.ts";
import { begin, cancel, incubation } from "../src/family.ts";
import { growth } from "../src/growth.ts";
import { care } from "../src/care.ts";
import { decode } from "../src/archive.ts";
import { plate } from "../src/fieldGuide.ts";
import { describe } from "../src/journal.ts";
import {
  commission,
  establish,
  nextTask,
  reserve,
  supplies,
  projects,
  extinct,
} from "../src/institute.ts";
import { receive } from "../src/transfer.ts";
const reload = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
export function verifyDivingSpecies(name: AirBreather) {
  test(name + "：入水、攝食、浮升換氣、保存中的倒數與後續潛游", () => {
    const w = demo(name);
    const a = w.animals[0],
      cash = w.cash;
    assert.ok(edit(w, 4 + N * 6, name));
    assert.equal(w.cash, cash);
    assert.match(care(w, a).summary, /海生肉食/);
    let fed = false;
    for (let i = 0; i < 900 && a.action !== "浮升換氣"; i++) {
      tick(w);
      if (a.action === "進食") fed = true;
    }
    assert.ok(fed);
    assert.equal(a.action, "浮升換氣");
    assert.equal(a.timer, surfaceTicks);
    assert.equal(a.lastAir, w.time);
    assert.ok(w.time >= pelagic[name].dive);
    assert.match(
      describe(a.journal!.find((e) => e.kind === "浮升換氣")!),
      /肺/,
    );
    const copy = reload(w);
    const at = a.lastAir;
    for (let i = 0; i < surfaceTicks + 2; i++) {
      tick(w);
      tick(copy);
    }
    assert.notEqual(a.action, "浮升換氣");
    assert.deepEqual(w, copy);
    for (let i = 0; i < 900 && a.lastAir === at; i++) tick(w);
    assert.ok(a.lastAir! > at!);
    assert.equal(a.thirst, 0);
    assert.equal(a.health, 100);
    a.lastAir = w.time + 1;
    assert.throws(() => reload(w));
  });
  test(name + "：妊娠、取消、跨存檔生產、親子與經營收入", () => {
    let w = demo(name, false, true);
    if (name === "細吻魚龍") {
      const before = structuredClone(w);
      assert.match(begin(w, 1, 2), /擴充 4 格/);
      assert.deepEqual(w, before);
      while (w.cash < 4 * toolCost("池塘") && w.time < 1200) tick(w);
      assert.ok(w.tickets > 0);
      const plan = pondPlan(w,1);
      assert.ok(plan.next,plan.issue);
      assert.equal(plan.cells.length,4);
      w = reload(plan.next);
    }
    assert.equal(begin(w, 1, 2), "");
    assert.ok(cancel(w, 1));
    assert.equal(begin(w, 2, 1), "");
    for (let i = 0; i < 2000 && !w.animals[0].brood?.laid; i++) tick(w);
    const conceived = w.animals[0].brood?.laid;
    assert.ok(conceived);
    assert.equal(cancel(w, 1), false);
    w = reload(w);
    for (let i = 0; i < 2000 && !w.animals[3]; i++) tick(w);
    assert.equal(w.animals.length, 4);
    assert.ok(w.time >= conceived + incubation[name] * 10);
    const pup = w.animals[3];
    assert.equal(pup.lastAir, w.time);
    assert.equal(growth(pup, w.time).stage, "幼年");
    assert.equal(pup.parents?.dam, 1);
    assert.equal(pup.parents?.sire, 2);
    assert.deepEqual(
      pup.parents?.traits,
      offspring(w.animals[0], w.animals[1], w.time),
    );
    assert.ok(w.sales && w.keeper && w.views);
    assert.equal(w.cash, 6000 + w.tickets + w.sales - w.spent);
    assert.deepEqual(reload(w), w);
  });
  if (isCetacean(name)) return;
  test(name + "：從空地完成發掘、考證、復育、檢疫與安置，禁止放歸", () => {
    let w = fresh();
    assert.ok(extinct(name));
    assert.match(plate(name).era, /推測重建/);
    assert.equal(establish(w), "");
    assert.equal(nextTask(w, name), "發掘");
    for (let i = 0; i < 14 && nextTask(w, name); i++) {
      const t = nextTask(w, name)!;
      if (!w.institute!.materials) assert.equal(supplies(w), "");
      assert.equal(commission(w, name, t), "");
      for (let k = 0; k < projects[t].ticks; k++) tick(w);
      w = reload(w);
    }
    assert.equal(w.institute!.current?.phase, "可安置");
    assert.ok(reserve(w, "放歸"));
    const before = structuredClone(w);
    assert.ok(receive(w, 5 + N * 6));
    assert.deepEqual(w, before);
    for (let x = 3; x <= 11; x++)
      for (let y = 4; y <= 10; y++) {
        const edge = x === 3 || x === 11 || y === 4 || y === 10;
        const tool = edge
          ? x === 4 && y === 4
            ? "工作門"
            : "圍欄"
          : y === 5 && x === 5
            ? "食臺"
            : "池塘";
        assert.equal(edit(w, x + N * y, tool), "");
      }
    const p = 6 + N * 6;
    assert.equal(receive(w, p), "");
    assert.equal(w.animals.length, 1);
    assert.equal(w.animals[0].lastAir, w.time);
    assert.ok(receive(w, p + 1));
    assert.deepEqual(reload(w), w);
  });
}
