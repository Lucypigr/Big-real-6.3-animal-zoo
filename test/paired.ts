import { assign } from "../src/workzones.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, tick, gate, type World } from "../src/world.ts";
import {
  recruit,
  recruitPartner,
  toggleBackup, canCover, requestBreak, course, candidates, dispatch,
  inspectFence,
  reserved,
  validPersonnel,
  outsource,
} from "../src/personnel.ts";
import { decode } from "../src/archive.ts";
function start(pair = true, partner = false) {
  const w = demo();
  assert.equal(recruit(w), "");
  if (partner) assert.equal(recruitPartner(w), "");
  for (const p of [65, 69]) assert.equal(inspectFence(w, p), "");
  assert.equal(assign(w, "維護員", [[65, 69]]), "");
  if (pair) w.personnel!.paired = true;
  advance(w, () => w.personnel!.staff.job !== null);
  return w;
}
function advance(w: World, until: () => boolean) {
  for (let n = 0; n < 1500 && !until(); n++) tick(w);
  assert.ok(until());
}
const restore = (w: World) =>
  decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
test("兩站結算、在途讀檔與單站對照", () => {
  const w = start(),
    single = start(false);
  assert.equal(reserved(w.personnel!), 2);
  const copy = restore(w);
  for (const v of [w, copy, single]) {
    const a = v.personnel!;
    advance(v, () => a.repairs === 1);
    assert.equal(a.stock, 2);
    assert.equal(a.staff.job !== null, v !== single);
    assert.equal(a.spare, undefined);
    assert.deepEqual(restore(v), v);
    advance(v, () => a.repairs === 2);
    assert.equal(a.stock, 1);
    assert.equal(reserved(a), 0);
  }
  assert.deepEqual(copy, w);
  console.log("second completion", single.time, w.time);
  assert.ok(w.time < single.time);
});
test("下班、取消連站或外包第二站均攜餘料返站", () => {
  for (const mode of ["停班", "取消", "外包"]) {
    const w = start(),
      a = w.personnel!;
    if (mode === "停班") a.shift = "停班";
    if (mode === "取消") delete a.paired;
    if (mode === "外包")
      assert.equal(outsource(w, a.staff.job === 65 ? 69 : 65), "");
    advance(w, () => a.repairs === 1);
    assert.equal(a.staff.job, null);
    assert.equal(reserved(a), 1);
    assert.deepEqual(restore(w), w);
    advance(w, () => a.staff.p === gate);
    assert.equal(reserved(a), 0);
    assert.equal(a.stock, 2);
  }
});
test("雙人先各接一站，無第三單不多領，拒絕異常備料", () => {
  const w = start(true, true),
    a = w.personnel!;
  assert.ok(a.partner?.staff.job);
  assert.equal(a.spare, undefined);
  assert.equal(reserved(a), 2);
  assert.deepEqual(restore(w), w);
  a.spare = a.partner.spare = true;
  assert.equal(validPersonnel(w), false);
});
test("途中改區不取消首單，不再接區外第二單", () => {
  const w = start(),
    a = w.personnel!,
    first = a.staff.job!;
  assert.equal(assign(w, "維護員", [[first, first]]), "");
  assert.equal(a.staff.job, first);
  advance(w, () => a.repairs === 1);
  assert.equal(a.staff.job, null);
  advance(w, () => a.staff.p === gate);
  assert.equal(a.stock, 2);
  assert.equal(reserved(a), 0);
  assert.ok(a.wear[first === 65 ? 69 : 65] >= 8);
  assert.deepEqual(restore(w), w);
});

function splitTeam() {
  const w=demo();
  assert.equal(recruit(w),"");
  assert.ok(toggleBackup(w));
  assert.equal(recruitPartner(w),"");
  assert.equal(inspectFence(w,65),"");
  assert.equal(inspectFence(w,69),"");
  assert.equal(assign(w,"維護乙",[[65,65]]),"");
  assert.equal(assign(w,"維護員",[[69,69]]),"");
  return w;
}
test("停班分區保留、替班兩方向均可出勤，途中停用不重派或重複扣料",()=>{
  for (const second of [true,false]) {
    const w=splitTeam(),team=w.personnel!;
    const other=second?team:team.partner!, member=second?team.partner!:team;
    const p=second?69:65;
    other.shift="停班";
    member.paired=true;
    const original=restore(w);
    assert.equal(toggleBackup(w,second),"");
    advance(w,()=>!!member.covering);
    assert.equal(member.staff.job,p);
    assert.equal(other.hours,0);
    assert.ok(dispatch(w,p));
    assert.ok(outsource(w,p));
    assert.equal(toggleBackup(w,second),"");
    other.shift="全天";
    const mid=restore(w);
    assert.deepEqual(mid,w);
    while(w.time<1500&&!member.covered){
      tick(w);tick(mid);
      assert.notEqual(other.staff.job,p);
    }
    assert.deepEqual(w,mid);
    assert.equal(member.covered,1);
    assert.equal(other.repairs,0);
    assert.equal(team.stock+member.repairs,3);
    assert.equal(member.paid,16*Math.floor(member.hours/100));
    assert.deepEqual(w.workzones,original.workzones);
    while(original.time<w.time) tick(original);
    assert.ok(original.personnel!.wear[p]>=8);
    assert.deepEqual(restore(w),w);
  }
});
test("休息、培訓與早晚交班依當下勤務切換，不跨入未分派區域",()=>{
  const w=splitTeam(), a=w.personnel!, b=a.partner!;
  toggleBackup(w,true);
  assert.equal(canCover(w,true),false);
  assert.equal(requestBreak(w),"");
  assert.equal(canCover(w,true),true);
  advance(w,()=>!a.rest);
  assert.equal(canCover(w,true),false);
  assert.equal(course(w),"");
  assert.equal(canCover(w,true),true);
  advance(w,()=>a.trained);
  assert.equal(canCover(w,true),false);
  a.shift="早班"; b.shift="晚班";
  advance(w,()=>w.time===300);
  assert.equal(canCover(w,true),true);
  assert.ok(!candidates(w,true).includes(50));
  assert.deepEqual(restore(w),w);
});
test("連站出勤中排休，保留首站但不接第二站",()=>{
  const w=start(), a=w.personnel!;
  assert.ok(a.spare);
  assert.equal(requestBreak(w),"");
  advance(w,()=>a.repairs===1);
  assert.equal(a.staff.job,null);
  advance(w,()=>a.staff.p===gate);
  assert.equal(reserved(a),0);
  assert.equal(a.stock,2);
  assert.deepEqual(restore(w),w);
});
test("拒絕無工單的替班標記、超報代修數和無同事的替班設定",()=>{
  for(const patch of [{backup:1},{covering:true},{covered:1},{covered:-1}]){
    const w=splitTeam();
    Object.assign(w.personnel!,patch);
    assert.throws(()=>restore(w));
  }
  const w=demo();
  recruit(w);
  w.personnel!.backup=true;
  assert.throws(()=>restore(w));
});
test("兩區同分先修本區，指定工單先於自動替班且不列入代修",()=>{
  const w=splitTeam(), a=w.personnel!, b=a.partner!;
  a.shift=b.shift="停班";
  advance(w,()=>a.wear[65]===12 && a.wear[69]===12);
  assert.ok(a.wear[50]>=8);
  a.shift="全天";
  toggleBackup(w);
  assert.deepEqual(candidates(w),[69,65]);
  assert.equal(dispatch(w,65),"");
  assert.deepEqual(candidates(w),[65,69]);
  tick(w);
  assert.equal(a.staff.job,65);
  assert.equal(a.covering,undefined);
  advance(w,()=>a.repairs===1);
  assert.equal(a.covered,undefined);
  assert.deepEqual(restore(w),w);
});
