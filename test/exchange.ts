import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, tick } from "../src/world.ts";
import { decode } from "../src/archive.ts";
import { newPark } from "../src/regions.ts";
import { found, visit } from "../src/federation.ts";
import { drill } from "../src/hazards.ts";
import { exchange, unpack } from "../src/exchange.ts";
import { rotate, saveKey, resume, fits } from "../src/storage.ts";
import parks from "../src/estate.json" with { type: "json" };
const data = (world: unknown) => JSON.stringify({ world, date: "2026-12-30" });
test("完整園區匯入舊版並保留所有分園、在途遊客、災害倒數及物種依賴", () => {
  const w = demo();
  assert.equal(found(w, 4), "");
  drill(w);
  for (let i = 0; i < 134; i++) tick(w);
  const second = visit(w, 1);
  const raw = exchange(second, "濕地", "園長");
  const r = unpack(raw);
  assert.match(r.info, /2 園/);
  assert.ok(JSON.parse(raw).species.includes("灣鱷"));
  const back = visit(r.world, 0);
  assert.equal(back.time, w.time);
  assert.deepEqual(back.hazards, w.hazards);
  assert.deepEqual(back.guests, w.guests);
  for (const p of parks) {
    const old = decode(data(p)).world;
    assert.deepEqual(unpack(exchange(old, "原園", "作者")).world, old);
  }
});
test("挑戰只重建區域、種子與任務，不含匯出者現金或成績", () => {
  const source = demo();
  for (let stage = 0; stage < 6; stage++) {
    const raw = exchange(source, "潮汐", "旅人", {
      stage,
      region: 3,
      seed: 123456,
    });
    assert.deepEqual(unpack(raw).world, newPark("挑戰", stage, 3, 123456));
    assert.doesNotMatch(raw, /cash|animals|score/);
  }
  assert.throws(() =>
    exchange(source, "潮汐", "旅人", { stage: 8, region: 3, seed: 123 }),
  );
  assert.throws(() =>
    exchange(source, "潮汐", "旅人", {
      stage: 1,
      region: 3,
      seed: 123,
      best: 500,
    } as any),
  );
});
test("交換包拒絕異常署名、修改、異常收支、未知版本、超額與多餘欄位", () => {
  const w = demo(),
    raw = exchange(w, "霧谷", "旅人");
  assert.throws(() => exchange(w, " ", "旅人"));
  assert.throws(() => exchange(w, "家園", "甲\n乙"));
  assert.throws(() => unpack(raw.replace("霧谷", "港灣")), /校驗/);
  assert.throws(
    () => unpack(raw.replace('"version":1', '"version":2')),
    /版本/,
  );
  assert.throws(
    () => unpack(JSON.stringify({ ...JSON.parse(raw), url: "file" })),
    /欄位/,
  );
  assert.ok(!fits("漢".repeat(1000001)));
  assert.throws(() => unpack("漢".repeat(1000001)), /3 MB/);
  w.cash++;
  assert.throws(() => exchange(w, "故障", "作者"), /存檔/);
});
function storage() {
  const files = new Map<string, string>();
  return {
    files,
    getItem: (name: string) => files.get(name) ?? null,
    setItem: (name: string, s: string) => {
      files.set(name, s);
    },
  };
}
test("自動檔損壞從備份復原，保留原檔與兩代存讀能力", () => {
  const store = storage(),
    key = saveKey + "自動";
  const w = demo(),
    old = data(w);
  rotate(store, key, old);
  tick(w);
  rotate(store, key, data(w));
  assert.equal(resume(store).data?.world.time, 1);
  store.files.set(key, "損壞");
  const r = resume(store);
  assert.ok(r.backup && r.invalid);
  assert.equal(r.data?.world.time, 0);
  rotate(store, key, data(w));
  assert.equal(store.getItem(key + ".bak"), old);
  assert.ok(
    [...store.files].some(
      ([k, v]) => k.startsWith(key + ".invalid.") && v === "損壞",
    ),
  );
  store.files.set(key, "無效");
  store.files.set(key + ".bak", "無效");
  assert.equal(resume(store).data, undefined);
  assert.equal(resume(store).invalid, true);
});
test("備份滿額、寫入滿額、異常現金皆不覆寫原有效進度", () => {
  const store = storage(),
    key = saveKey + "甲";
  const w = demo(),
    old = data(w);
  rotate(store, key, old);
  tick(w);
  for (const bad of [key + ".bak", key]) {
    assert.throws(
      () =>
        rotate(
          {
            ...store,
            setItem(k, v) {
              if (k === bad) throw Error("滿額");
              store.setItem(k, v);
            },
          },
          key,
          data(w),
        ),
      /滿額/,
    );
    assert.equal(store.getItem(key), old);
  }
  w.cash++;
  assert.throws(() => rotate(store, key, data(w)), /存檔檢查/);
  assert.equal(store.getItem(key), old);
});
