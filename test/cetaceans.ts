import { test } from "node:test";
import assert from "node:assert/strict";
import { cetaceans, pods } from "../src/cetaceans.ts";
import { isMarineReptile, isAirBreather } from "../src/ichthyosaurs.ts";
import { fresh, tick, edit, N, type World } from "../src/world.ts";
import { plate } from "../src/fieldGuide.ts";
import { assess } from "../src/welfare.ts";
import { decode } from "../src/archive.ts";
import { receive } from "../src/transfer.ts";
import {
  establish,
  commission,
  nextTask,
  reserve,
  supplies,
  projects,
  extinct,
} from "../src/institute.ts";
import { verifyDivingSpecies } from "./diving.ts";
const reload = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
for (const name of cetaceans) {
  verifyDivingSpecies(name);
  test(name + "：救援與檢疫後可放歸或有條件安置，入池檢查同伴需求", () => {
    let w = fresh();
    assert.equal(extinct(name), false);
    assert.ok(isAirBreather(name) && !isMarineReptile(name));
    assert.match(plate(name).era, /現代/);
    assert.equal(establish(w), "");
    assert.equal(nextTask(w, name), "救援");
    for (let i = 0; i < 8 && nextTask(w, name); i++) {
      const t = nextTask(w, name)!;
      if (!w.institute!.materials) assert.equal(supplies(w), "");
      assert.equal(commission(w, name, t), "");
      for (let j = 0; j < projects[t].ticks; j++) tick(w);
      w = reload(w);
    }
    assert.equal(w.institute?.current?.phase, "可安置");
    const release = reload(w);
    assert.equal(reserve(release, "放歸"), "");
    assert.ok(reserve(release, "放歸"));
    assert.equal(release.institute?.points, w.institute!.points + 2);
    const before = structuredClone(w);
    assert.ok(receive(w, 6 + N * 7));
    assert.deepEqual(w, before);
    for (let x = 3; x <= 11; x++)
      for (let y = 4; y <= 10; y++) {
        const edge = x === 3 || x === 11 || y === 4 || y === 10;
        const tool = edge
          ? x === 4 && y === 4
            ? "工作門"
            : "圍欄"
          : x === 5 && y === 5
            ? "食臺"
            : "池塘";
        assert.equal(edit(w, x + N * y, tool), "");
      }
    const p = 6 + N * 7;
    assert.equal(receive(w, p), "");
    assert.equal(w.animals[0].lastAir, w.time);
    const social = () =>
      assess(w, w.animals[0]).rows.find(([k]) => k === "同種同伴")?.[2];
    assert.equal(social(), !pods[name].space.social);
    assert.equal(edit(w, p + 1, name), "");
    assert.equal(social(), true);
    assert.deepEqual(reload(w), w);
  });
}

import {demo} from "../src/world.ts";
import {begin} from "../src/family.ts";
import { pondPlan } from "../src/pondPlan.ts";
import { holdTicks, mammalCare, nurse } from "../src/nursing.ts";
import { podCare } from "../src/podCare.ts";

for (const name of cetaceans)
  test(name + " 母幼停游才轉移營養，換氣優先且重載可接續側身哺乳", () => {
    assert.equal(mammalCare("普通魚龍"), false);
    const w = pondPlan(demo(name), 1).next!;
    assert.equal(edit(w, 124, "食臺"), "");
    assert.equal(begin(w, 1, 2), "");
    w.nursing = true;
    const dam = w.animals[0];
    while (w.time < 6000 && dam.journal?.at(-1)?.kind !== "哺乳給") tick(w);
    const calf = w.animals.find((a) => a.parents)!;
    assert.equal(calf.journal!.at(-1)!.kind, "接受哺乳");
    const at = w.time;
    for (const reason of ["換氣", "游動", "正常"]) {
      const copy = structuredClone(w);
      const mother = copy.animals[0],
        child = copy.animals.find((a) => a.parents)!;
      mother.journal!.pop();
      child.journal!.pop();
      child.hunger += 15;
      mother.hunger -= 15;
      if (reason === "換氣") mother.lastAir = at + holdTicks - pods[name].dive;
      if (reason === "游動") child.t = 0.1;
      nurse(copy, new Map(copy.animals.map((a) => [a.id, a])));
      assert.equal(child.hunger, calf.hunger + (reason === "正常" ? 0 : 15));
    }
    const replay = reload(w);
    for (let t = 0; t < holdTicks; t++) {
      for (const [a, b] of [
        [calf, dam],
        [dam, calf],
      ]) {
        const pose = podCare(a, b, w.time, 0)!;
        assert.ok(Math.hypot(pose.dx, pose.dz) < 1.5);
        assert.equal(a.action, "社交");
        assert.ok(w.time - a.lastAir! < pods[name].dive);
        if (t === 14) assert.equal(pose.weight, 1);
      }
      tick(w);
      tick(replay);
    }
    assert.equal(podCare(dam, calf, w.time, 0), undefined);
    assert.deepEqual(replay, w);
    assert.equal(calf.journal!.filter((e) => e.kind === "接受哺乳").length, 1);
  });
