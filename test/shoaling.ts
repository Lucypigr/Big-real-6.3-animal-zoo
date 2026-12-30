import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, tick, deliveryPath, gate } from "../src/world.ts";
import { enableHerd } from "../src/herd.ts";
import { decode } from "../src/archive.ts";
import { swimStep, neighbours, schooling } from "../src/shoaling.ts";
test("巡遊依同伴泳向調整，不跟隨不同水位、不同物種或隔岸同伴", () => {
  const w = demo("河鱸", true),
    [a, b, c] = w.animals;
  const choose = () => swimStep(w, a, [81, 83], 0.4);
  assert.equal(choose(), 81);
  enableHerd(w, true);
  b.p = 96;
  c.p = 112;
  b.path = [97];
  c.path = [113];
  b.action = c.action = "巡遊";
  assert.equal(choose(), 83);
  c.species = "黃鱸";
  assert.equal(choose(), 81);
  c.species = "河鱸";
  w.land[112].h = 1;
  assert.equal(choose(), 81);
  w.land[112].h = 0;
  for (const p of [96, 97, 98]) w.land[p].type = "草地";
  assert.deepEqual(neighbours(w, a), []);
  assert.equal(choose(), 81);
  assert.equal(schooling(demo("玻璃梭鱸").animals[0]), false);
});
test("群游只在可行出口選路，停用後還原巡遊；存讀後續游一致", () => {
  const w = demo("錦鯉", true),
    a = w.animals[0];
  enableHerd(w, true);
  assert.equal(swimStep(w, a, [83], 0.12), 83);
  for (let n = 0; n < 260; n++) tick(w);
  const v = decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
  for (let n = 0; n < 500; n++) {
    tick(w);
    tick(v);
  }
  assert.deepEqual(v, w);
  enableHerd(v, false);
  assert.equal(swimStep(v, v.animals[0], [81, 83], 0.55), 83);
});
import { fresh, edit } from "../src/world.ts";
import { quoteBrush } from "../src/brush.ts";
import { feedingAlert } from "../src/shoaling.ts";
test("兩端供餐仍會困住中間魚，選頭魚也能看到警告；加開中繼食臺後復原", () => {
  const w = quoteBrush(fresh(), {
    a: 79,
    b: 85,
    bend: 172,
    level: 0,
    stroke: "蓄水",
    shape: "曲線",
  }).world!;
  for (const p of [78, 86]) assert.equal(edit(w, p, "食臺"), "");
  for (const p of [95, 127, 99]) assert.equal(edit(w, p, "錦鯉"), "");
  enableHerd(w, true);
  const [a, b] = w.animals;
  for (let i = 0; i < 120; i++) tick(w);
  assert.match(feedingAlert(w, a), /#2/);
  assert.equal(edit(w, 142, "食臺"), "");
  assert.equal(feedingAlert(w, a), "");
  const initial = w.land[142].stock;
  let ate = false;
  for (let i = 0; i < 500; i++) {
    tick(w);
    if (b.action === "進食") ate = true;
  }
  assert.ok(ate);
  assert.ok(w.land[142].stock < initial && b.health === 100);
  w.land[142].stock = 0;
  assert.match(feedingAlert(w, a), /#2/);
});

import { fishTags } from "../src/fishTags.ts";
test("魚群標籤保留六個 44px 點擊區，避開相鄰魚體與操作列", () => {
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [320, 568],
    [568, 320],
  ]) {
    const blocked = [
      { left: 0, top: 0, right: width, bottom: 66 },
      { left: width - 70, top: 73, right: width, bottom: height - 68 },
      { left: 0, top: height - 66, right: width, bottom: height },
    ];
    const last = new Map<number, number>();
    const points = Array.from({ length: 6 }, (_, j) => ({
      id: j + 1,
      x: width * 0.45 + j * 3,
      y: height * 0.5 + j * 2,
    }));
    const labels = fishTags(points, width, height, blocked, last);
    assert.equal(labels.length, 6);
    for (const l of labels) {
      assert.ok(
        l.x >= 22 && l.x <= width - 22 && l.y >= 22 && l.y <= height - 22,
      );
      assert.ok(
        blocked.every(
          (b) =>
            l.x + 22 <= b.left ||
            l.x - 22 >= b.right ||
            l.y + 22 <= b.top ||
            l.y - 22 >= b.bottom,
        ),
      );
      assert.ok(
        labels.every(
          (o) =>
            o === l || Math.abs(o.x - l.x) >= 44 || Math.abs(o.y - l.y) >= 44,
        ),
      );
      const p = points[l.id - 1];
      assert.ok(
        Math.hypot(
          l.x + Math.cos(l.angle) * (l.length + 22) - p.x,
          l.y + Math.sin(l.angle) * (l.length + 22) - p.y,
        ) < 1,
      );
    }
    assert.deepEqual(fishTags(points, width, height, blocked, last), labels);
  }
});
test("魚群靠近上緣改用側向或下方標籤，無空間時不擋控制項", () => {
  const pos = [{ id: 11, x: 21, y: 30 }];
  const map = new Map<number, number>();
  const [tag] = fishTags(
    pos,
    390,
    844,
    [{ left: 0, right: 390, top: 0, bottom: 60 }],
    map,
  );
  assert.ok(tag.y >= 82);
  assert.deepEqual(
    fishTags(
      pos,
      390,
      844,
      [{ left: 0, right: 390, top: 0, bottom: 844 }],
      map,
    ),
    [],
  );
  assert.equal(map.size, 0);
});

import { banks, projectBank, bankOptics, schoolBed } from "../src/bank.ts";
test("同框池岸依深度銜接池底；露出水面的礫石不變，退出可還原", () => {
  const w = demo("河鱸", true);
  const raw = banks(w.land, true);
  assert.equal(raw.depth.length * 3, raw.positions.length);
  const { colors, depth } = projectBank(
    raw,
    raw.positions.map(() => 0),
  );
  const before = colors.slice();
  const bright = bankOptics(colors, depth);
  assert.equal(depth.length * 4, bright.length);
  assert.ok(depth.some((d) => d === 0) && depth.some((d) => d > 0.95));
  for (const [i, d] of depth.entries()) {
    assert.ok(d >= 0 && d <= 1);
    assert.equal(bright[4 * i + 3], 1);
    for (let c = 0; c < 3; c++) {
      const j = i * 4 + c;
      if (d === 0) assert.ok(Math.abs(bright[j] - colors[j]) < 1e-6);
      if (d === 1)
        assert.ok(
          Math.abs(bright[j] * [233, 213, 181][c] - schoolBed[c]) < 1e-4,
        );
    }
  }
  assert.deepEqual(colors, before);
});

test("同池巡查保留主角，同水位跨種選傷餓，原同框保持同種", async () => {
  const { perchPond } = await import("../src/mixing.ts");
  const { shoal, waterAlert } = await import("../src/observe.ts");
  const { edit } = await import("../src/world.ts");
  const w = perchPond();
  for (const p of [81,83,97]) assert.equal(edit(w,p,"黃鱸"),"");
  const first = w.animals[0], injured = w.animals[8], hungry = w.animals[7];
  injured.health = 90;
  injured.hunger = 85;
  hungry.hunger = 76;
  assert.equal(waterAlert(injured),"傷");
  assert.equal(waterAlert(hungry),"餓");
  const original = structuredClone(w);
  const ids = shoal(w,first,true);
  assert.equal(ids.length,6);
  assert.deepEqual(ids.slice(0,3),[1,9,8]);
  assert.deepEqual(shoal(w,first).sort(),[1,2,3]);
  assert.deepEqual(w,original);
  w.animals.reverse();
  assert.deepEqual(shoal(w,first,true),ids);
  w.land[injured.p].h++;
  assert.ok(!shoal(w,first,true).includes(injured.id));
});

test("所有登錄水生池的同池巡查均可由任一尾進入，不改變世界", async () => {
  const { catalog } = await import("../src/world.ts");
  const { shoal } = await import("../src/observe.ts");
  for (const s of Object.keys(catalog) as (keyof typeof catalog)[]) {
    if(catalog[s].domain !== "水生") continue;
    const w = demo(s,true), original = structuredClone(w);
    for (const a of w.animals) {
      const ids = shoal(w,a,true);
      assert.equal(ids[0],a.id,s);
      assert.deepEqual(ids.sort(),[1,2,3],s);
    }
    assert.deepEqual(w,original);
  }
});

import {begin,related} from "../src/family.ts";
import {plate} from "../src/fieldGuide.ts";
import {recipe} from "../src/trayMenu.ts";
import {pondPlan} from "../src/pondPlan.ts";
import {growth} from "../src/growth.ts";
for(const species of ["歐鯽","草魚"] as const){
  for (const breeding of [false, true])
    test(
      species +
        (breeding ? "繁育池" : "一般池") +
        "群游、配對、取食、幼魚家譜與存讀",
      () => {
        let w = demo(species, false, breeding);
        for (const [p,tile] of w.land.entries())
          if (tile.type === "食臺") assert.ok(deliveryPath(w,gate,p),species+" 食臺 "+p);
        assert.equal(
          plate(species).latin,
          species === "歐鯽"
            ? "Carassius carassius"
            : "Ctenopharyngodon idella",
        );
        assert.equal(
          recipe({ species }).name,
          species === "歐鯽" ? "藻蟲顆粒" : "嫩草顆粒",
        );
        assert.ok(w.animals.every(schooling));
        assert.equal(neighbours(w, w.animals[0]).length, 2);
        if (species === "草魚" && !breeding) {
          const before = structuredClone(w);
          assert.match(begin(w, 1, 2), /擴充 1 格/);
          assert.deepEqual(w, before);
          w = pondPlan(w, 1).next!;
          assert.equal(w.cash, before.cash - 80);
        }
        assert.equal(begin(w, 1, 2), "");
        let meal = 0;
        for (let i = 1; i <= 5000; i++) {
          tick(w);
          const child = w.animals.find((a) => a.parents);
          if (child?.action === "進食") meal ||= w.time;
          assert.ok(w.animals.every((a) => a.health === 100));
          if (i % 500 === 0 || (meal && i === meal)) {
            const replay = decode(
              JSON.stringify({ world: w, date: "2026-12-30" }),
            ).world;
            assert.deepEqual(replay, w);
            w = replay;
          }
        }
        const child = w.animals.find((a) => a.parents)!;
        assert.equal(child.parents!.dam, 1);
        assert.equal(child.parents!.sire, 2);
        assert.ok(child.parents!.traits);
        assert.ok(related(w, w.animals[0], child));
        assert.ok(meal > child.rearedSince! && meal - child.rearedSince! < 900);
        assert.ok(w.tickets > 0 && w.views > 0);
        assert.equal(growth(child, child.rearedSince!).stage, "幼年");
      },
    );
}
