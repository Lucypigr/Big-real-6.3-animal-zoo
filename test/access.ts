import assert from "node:assert/strict";
import { test } from "node:test";
import { restoreOptions } from "../src/access.ts";
import { nature } from "../src/sound.ts";
import { fresh, edit } from "../src/world.ts";
import { center } from "../src/terrain.ts";

test("損壞或不相容的本機閱讀設定逐項回復，保留有效靜音", () => {
  const baseline = restoreOptions(null);
  assert.deepEqual(restoreOptions("{"), baseline);
  assert.deepEqual(restoreOptions("null"), baseline);
  assert.deepEqual(
    restoreOptions(
      JSON.stringify({
        font: 99,
        volume: -5,
        contrast: "true",
        captions: 1,
        reduced: [],
        spacious: true,
      }),
    ),
    { ...baseline, spacious: true },
  );
  for (const font of [15, 17, 19])
    assert.deepEqual(restoreOptions(JSON.stringify({ font, volume: 0 })), {
      ...baseline,
      font,
      volume: 0,
    });
});
test("不啟用聲音也能收到帶方向的已發生事件，停用字幕不送出", () => {
  const w = fresh(),
    mix = nature();
  const heard: [string, number][] = [];
  assert.equal(edit(w, 112, "赤狐"), "");
  const cam = {
    target: { x: center(7), z: center(7) },
    alpha: -Math.PI / 2,
    radius: 5,
  };
  mix.caption((key, pan) => heard.push([key, pan]));
  mix.volume(0);
  mix.update(w, cam);
  w.animals[0].p++;
  w.time++;
  mix.update(w, cam);
  mix.update(w, cam);
  assert.equal(heard.length, 1);
  assert.equal(heard[0][0], "step");
  assert.ok(heard[0][1] > 0);
  mix.build();
  assert.deepEqual(heard[1], ["build", 0]);
  mix.caption(undefined);
  mix.build();
  assert.equal(heard.length, 2);
  assert.equal(mix.enabled, false);
});
