
import { room } from "./population.ts";
import {buildCanopy} from "./climbingFrame.ts";
import {isPrimate} from "./primates.ts";
import { forgetCheck } from "./rounds.ts";
import {detach} from "./bonds.ts";
import { pedigree } from "./lifetime.ts";
import { edit, gate, links, route, catalog, type World } from "./world.ts";
import { sex } from "./family.ts";
import { assess, targets } from "./welfare.ts";
import { vetWay, recruit } from "./vet.ts";
import { openWard } from "./ward.ts";
import { identity } from "./passport.ts";
import { allocate, openLedger } from "./finance.ts";
import { decode } from "./archive.ts";
import { visit } from "./federation.ts";
type Animal = World["animals"][number];
function familyTree(w: World, id: number) {
  const family = pedigree(w);
  const ids = new Set([id]);
  // Move parents, siblings and descendants together. Never leave a pointer
  // to a different park's local ID in an active pedigree.
  for (const key of ids)
    for (const a of family) {
      const p = a.parents;
      if (p && (a.id === key || p.dam === key || p.sire === key)) {
        ids.add(a.id);
        ids.add(p.dam);
        ids.add(p.sire);
      }
    }
  return family.filter((a) => ids.has(a.id)).sort((a, b) => a.id - b.id);
}
export function kin(w: World, id: number) {
  const live = new Set(w.animals);
  return familyTree(w, id).filter((a) => live.has(a));
}
function blocked(w: World, members: Animal[]) {
  const ids = new Set(members.map((a) => a.id));
  if (members.some(a=>a.climb)) return "請等家族回到地面";
  if (w.watch?.incident) return "救援中";
  if (w.mixing?.alerts.some((p) => ids.has(p.hunter) || ids.has(p.target)))
    return "請先解除追逐";
  if (
    members.some(
      (a) =>
        a.health < 100 ||
        a.hunger > 85 ||
        a.thirst > 85 ||
        a.energy < 20 ||
        w.vet?.cases[a.id],
    )
  )
    return "請先穩定健康、體力及飲食";
  if (
    w.animals.some((a) => a.brood && (ids.has(a.id) || ids.has(a.brood.sire)))
  )
    return "請等繁育完成";
  if (
    w.vet?.ward?.ids.some((i) => ids.has(i)) ||
    ids.has(w.vet?.target ?? -1) ||
    [...ids].some(id => w.vet?.followUp?.[id]) ||
    w.vet?.orders.some((i) => ids.has(i))
  )
    return "請結束休養或巡診預約，並確認病歷複診";
  if (
    w.guests.some(
      (g) =>
        g.glimpse &&
        (ids.has(g.glimpse.subject) || ids.has(g.glimpse.peer ?? -1)),
    )
  )
    return "遊客觀賞中，請待離臺";
  return "";
}
function departure(
  w: World,
  to: World,
  members: Animal[],
  positions: number[],
) {
  const family = familyTree(w, members[0].id);
  const memorials = new Map(w.life?.records.map((r) => [r.animal.id, r]));
  const ids = new Map(family.map((a, i) => [a.id, to.next + i]));
  const d = w.district!,
    delta = to.time - w.time;
  const moved: Animal[] = [];
  for (const a of family) {
    const { species, id, parents, journal, passport, adultSince, rearedSince } =
      a;
    const key = identity(a, d.id);
    const record = memorials.get(id);
    const origin =
      record &&
      (record.origin ?? {
        park: d.id,
        id,
        at: record.at,
        reason: record.reason,
        ...(record.criticalSince === undefined
          ? {}
          : { criticalSince: record.criticalSince }),
      });
    (d.departures ??= []).push({
      id,
      at: w.time,
      to: to.district!.id,
      next: ids.get(id)!,
      ...(origin ? { memorial: origin } : {}),
      arrival: to.time,
      species,
      sex: sex(a),
      ...(parents ? { parents } : {}),
      ...(journal ? { journal } : {}),
      ...(passport ? { passport } : {}),
      ...(adultSince !== undefined ? { adultSince } : {}),
      ...(rearedSince !== undefined ? { rearedSince } : {}),
    });
    const b: Animal = {
      id: to.next++,
      species,
      p: record ? a.p : positions[moved.length],
      sex: sex(a),
      passport: { ...key, hop: key.hop + 1 },
      health: a.health,
      hunger: a.hunger,
      // Paid nutrition travels with the animal. Pending orders stay off the receiving ledger.
      ...(a.mealPlan && a.mealPlan > 0 ? {mealPlan:a.mealPlan} : {}),
      energy: a.energy,
      thirst: a.thirst,
      action: "適應",
      path: [],
      timer: 0,
      t: 0,
    };
    if (adultSince !== undefined) b.adultSince = adultSince + delta;
    if (rearedSince !== undefined) b.rearedSince = rearedSince + delta;
    if (a.contraception) b.contraception = true;
    if (a.lastAir !== undefined) b.lastAir = to.time;
    if (parents)
      b.parents = {
        ...parents,
        dam: ids.get(parents.dam)!,
        sire: ids.get(parents.sire)!,
      };
    if (record && origin) {
      b.action = "紀念";
      delete b.lastAir;
      const life = (to.life ??= { critical: {}, records: [] });
      life.records.push({
        animal: b,
        reason: record.reason,
        at: to.time,
        origin,
      });
    } else moved.push(b);
  }
  if (w.life)
    w.life.records = w.life.records.filter((r) => !ids.has(r.animal.id));
  detach(w,ids,to);
  w.animals = w.animals.filter((a) => !ids.has(a.id));
  for (const a of w.animals) {
    if (a.memory && ids.has(a.memory.peer)) delete a.memory;
    if (a.contact && ids.has(a.contact.peer)) delete a.contact;
  }
  for (const c of w.land) {
    if (c.share && ids.has(c.share.child)) delete c.share;
    if (
      c.lastView &&
      (ids.has(c.lastView.subject) || ids.has(c.lastView.peer ?? -1))
    ) {
      delete c.lastView;
      delete c.lastPair;
    }
    if (
      c.lastPair &&
      (ids.has(c.lastPair.subject) || ids.has(c.lastPair.peer ?? -1))
    )
      delete c.lastPair;
  }
  if (w.life) for (const id of ids.keys()) delete w.life.critical[id];
  if (w.vet?.rounds) for (const id of ids.keys()) forgetCheck(w,id);
  if (w.vet?.clearance) for (const id of ids.keys()) delete w.vet.clearance[id];
  to.animals.push(...moved);
  return moved;
}
type Offer = {
  error: string;
  setup?: number;
  world?: World;
  fare?: number;
  care?: number;
  positions?: number[];
  numbers?: number[];
  memorialCount?: number;
};
const fail = (error: string): Offer => ({ error });
export function relocate(
  source: World,
  destination: number,
  id: number,
): Offer {
  const w = structuredClone(source),
    to = w.peers?.find((p) => p.district?.id === destination);
  if (!to || !w.district || !w.animals.some((a) => a.id === id))
    return fail("園區或個體不存在");
  const members = kin(w, id),
    fare = 100 + 40 * members.length;
  const issue = blocked(w, members);
  if (issue) return fail(issue);
  if (w.cash < fare) return fail("運費不足，需 $" + fare);
  if (!to.vet) return fail("請先在接收園聘請獸醫");
  if (to.vet.ward || to.watch?.incident)
    return fail("請等接收園結束休養或救援");
  if (to.animals.length + members.length > to.land.length) return fail("接收園額滿");
  const species = members[0].species,
    fish = catalog[species].domain === "水生";
  const full = room(to,species,members.length);
  if (full) return fail("接收園 · "+full);
  const seen = new Set<number>();
  let reason = "接收園需要封閉棲地、食水與獸醫通路";
  for (const [p, c] of to.land.entries()) {
    if (seen.has(p) || c.type !== (fish ? "池塘" : "草地")) continue;
    const probe = structuredClone(to);
    probe.cash =
      Math.max(0, probe.cash) + catalog[species].cost * members.length;
    const positions: number[] = [];
    const area = new Set([p]);
    for (const tile of area) {
      seen.add(tile);
      for (const n of links(to, tile))
        if (
          fish
            ? to.land[n].type === "池塘" && to.land[n].h === c.h
            : ["草地", "池塘", "食臺"].includes(to.land[n].type)
        )
          area.add(n);
      if (positions.length === members.length || to.land[tile].type !== c.type)
        continue;
      if (!route(to, gate, true, (k) => links(to, tile).includes(k), vetWay))
        continue;
      if (!edit(probe, tile, species)) positions.push(tile);
    }
    if (positions.length !== members.length) continue;
    const group = probe.animals.slice(-members.length);
    const report = assess(probe, group[0]);
    if (report.boundary.length) continue;
    if (!group.every((a) => report.info.cells.has(a.p))) continue;
    if (!report.info.water || !report.info.stock) {
      reason = "接收區缺水或食臺無庫存";
      continue;
    }
    if (report.space < report.reserved) {
      reason = "接收區成年空間不足，需 " + report.reserved + " 格";
      continue;
    }
    const fault = report.rows.find(
      ([name, , ok]) => !ok && name !== "同種同伴",
    );
    if (fault) {
      reason = "接收區需改善" + fault[0];
      continue;
    }
    const result = structuredClone(w),
      target = result.peers!.find((a) => a.district!.id === destination)!;
    const moved = departure(result, target, members, positions);
    openLedger(result);
    result.cash -= fare;
    result.spent += fare;
    allocate(result, "animals", fare);
    openLedger(target);
    const message = openWard(target, moved[0].id);
    if (message) {
      reason = "接收園 · " + message;
      continue;
    }
    if (!moved.every((a) => target.vet!.ward!.ids.includes(a.id))) continue;
    try {
      const active = visit(result, destination)!;
      const world = decode(
        JSON.stringify({ world: active, date: new Date().toISOString() }),
      ).world;
      return {
        error: "",
        world,
        fare,
        care: to.cash - target.cash,
        positions,
        memorialCount: familyTree(w, id).length - members.length,
        numbers: moved.map((a) => a.id),
      };
    } catch {
      return fail("兩園存檔仍有相依紀錄，未扣費或移動");
    }
  }
  return fail(reason);
}

// Optional kit for an unused branch clearing. Existing exhibits, vegetation,
// terrain and water cannot be replaced by this automated construction.
export function prepare(source: World, destination: number, id: number): Offer {
  const draft = structuredClone(source);
  const peer = draft.peers?.find((p) => p.district?.id === destination);
  const a = draft.animals.find((a) => a.id === id);
  if (!peer || !a) return fail("找不到分園或個體");
  const fish = catalog[a.species].domain === "水生";
  // Extend the far row for long swimming runs, leaving a dry approach at the gate.
  const span = Math.max(
    3,
    fish ? targets[a.species].line : targets[a.species].pool,
  );
  const start = peer.cash;
  if (!peer.vet) {
    const why = recruit(peer);
    if (why) return fail(why);
  }
  for (let row = 1; row <= 6; row++)
    for (let col = 4; col <= 10; col++) {
      const p = row * 15 + col;
      const cell = peer.land[p];
      if (
        cell.type !== "草地" ||
        cell.h ||
        peer.enrichment?.[p] ||
        peer.canopy?.sites[p] ||
        peer.animals.some((b) => b.p === p || b.path.includes(p))
      )
        return fail("入口前 7×6 需未使用的平草地，請手動建置");
      const wall = row === 1 || row === 6 || col === 4 || col === 10;
      const longRow = row === (fish ? 5 : 4);
      const pond = longRow
        ? col >= 7 - Math.floor(span / 2) && col < 7 + Math.ceil(span / 2)
        : fish && row >= 3 && col >= 6 && col <= 8;
      const tool = wall
        ? row === 1 && col === 7
          ? "工作門"
          : row === 1 && (col === 6 || col === 8)
            ? "觀景臺"
            : "圍欄"
        : (col === 5 || col === 9) && row === 3
          ? "食臺"
          : pond
            ? "池塘"
            : null;
      if (tool) {
        const why = edit(peer, p, tool);
        if (why) return fail("接收園施工 · " + why);
      }
    }
  if (isPrimate(a.species)) {
    const why = buildCanopy(peer, 7 + 5 * 15);
    if (why) return fail("接收園攀爬架 · " + why);
  }
  const plan = relocate(draft, destination, id);
  if (plan.world) plan.setup = start - peer.cash;
  return plan;
}
