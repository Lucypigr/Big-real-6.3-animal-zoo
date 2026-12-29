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
