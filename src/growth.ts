import { stature } from "./traits.ts";
import { talonMap } from "./dromaeosaurs.ts";
import { scrubMap } from "./ceratopsians.ts";
import { shoalsMap } from "./terrapins.ts";
import { cliffMap } from "./pterosaurs.ts";
import { isMosasaur } from "./mosasaurs.ts";
import { isPlesiosaur } from "./plesiosaurs.ts";
import { pelagicMap } from "./ichthyosaurs.ts";
import { reefMap } from "./catsharks.ts";
import { den, burrows, isDenMammal } from "./foxes.ts";
import { fossils, fern } from "./permian.ts";
import { isPercid, percidMap } from "./school.ts";
import { isHadrosaur } from "./hadrosaurs.ts";
import { isElephant } from "./elephants.ts";
import { isBovid } from "./bovids.ts";
import { isCervid, isGrazer, grazers, pasture } from "./equids.ts";
import { stock } from "./school.ts";
import type { Species } from "./world.ts";
import type { Skeleton } from "@babylonjs/core";

// Game time from independent feeding to maturity, not biological ages.
// Percentages adjust the rest proportions on top of the overall size curve.
type Profile = {
  minutes: number;
  size: number;
  head: number;
  tail: number;
  appetite: number;
  fin?: number;
  dorsal?: number;
  wing?: number;
};
export const nursery = {
  密西西比短吻鱷: { minutes: 23, size: 0.41, head: 0.19, tail: -0.08, appetite: 0.13 },
  古巴鱷: { minutes: 21, size: .42, head: .17, tail: -.085, appetite: .15 },
  馬來長吻鱷: { minutes: 25, size: .4, head: .12, tail: -.125, appetite: .11 },
  澳洲淡水鱷: { minutes: 19, size: 0.43, head: 0.14, tail: -0.11, appetite: 0.12 },
  灣鱷: { minutes: 24, size: 0.45, head: 0.17, tail: -0.09, appetite: 0.14 },
  ...den((n) => ({
    minutes: burrows[n].minutes,
    size: burrows[n].size,
    head: burrows[n].head,
    tail: burrows[n].tail,
    appetite: 0.16,
  })),
  ...grazers((n) => ({
    minutes: pasture[n].minutes,
    size: pasture[n].size,
    head: pasture[n].head,
    tail: pasture[n].tail,
    appetite: 0.16,
  })),
  異齒龍: { minutes: 20, size: 0.51, head: 0.13, tail: -0.12, appetite: 0.12 },
  歐鯽: {minutes:10,size:.52,head:.15,tail:-.075,appetite:.155,fin:.09,dorsal:.12},
  草魚: {minutes:15,size:.412,head:.17,tail:-.09,appetite:.2,fin:.125,dorsal:.08},
  錦鯉: {
    minutes: 12,
    size: 0.46,
    head: 0.18,
    tail: -0.12,
    appetite: 0.18,
    fin: 0.13,
    dorsal: 0.09,
  },
  ...fossils((n) => ({
    minutes: fern[n].minutes,
    size: fern[n].size,
    head: fern[n].head,
    tail: fern[n].tail,
    appetite: 0.14,
  })),
  ...stock("nursery"),
  ...percidMap((p) => p.nursery),
  ...reefMap((p) => p.nursery),
  ...cliffMap((p) => p.nursery),
  ...shoalsMap((p) => p.nursery),
  ...scrubMap((p) => p.nursery),
  ...talonMap((p) => p.nursery),
  ...pelagicMap((p) => p.nursery),
  黑鳶: {
    minutes: 8,
    size: 0.81,
    head: 0.11,
    tail: -0.22,
    appetite: 0.12,
    wing: -0.09,
  },
  白腹海鵰: {
    minutes: 11,
    size: 0.84,
    head: 0.09,
    tail: -0.18,
    appetite: 0.13,
    wing: -0.08,
  },
  哈斯特鷹: {
    minutes: 13,
    size: 0.79,
    head: 0.12,
    tail: -0.17,
    appetite: 0.14,
    wing: -0.1,
  },
} satisfies Record<Species, Profile>;
type Animal = { species: Species; rearedSince?: number; adultSince?: number };
// Fictional care schedule. No age is inferred for adult imports from old saves.
export function seniorAt(a: Animal) {
  const span = nursery[a.species].minutes * 600;
  const adult =
    a.rearedSince === undefined ? a.adultSince : a.rearedSince + span;
  return adult === undefined ? Infinity : adult + span * 4;
}
export function ageReport(a: Animal, now: number) {
  const start = seniorAt(a);
  if (start === Infinity) return "未記錄成年日期，可從現在開始追蹤";
  if (now >= start)
    return "高齡照護 · 行動多耗 15% 體力，停止新配對。請縮短補給距離。";
  return "距老年約 " + Math.ceil((start - now) / 600) + " 分（1× 遊戲時間）";
}
export function youth(a: Animal, now: number) {
  if (a.rearedSince === undefined) return 0;
  return Math.max(
    0,
    1 - (now - a.rearedSince) / (nursery[a.species].minutes * 600),
  );
}
function subadult(a: Animal) {
  return Math.ceil(nursery[a.species].minutes * 600 * 0.52);
}
export function milestone(a: Animal, now: number) {
  if (now === seniorAt(a)) return "老年";
  if (a.rearedSince === undefined) return;
  const elapsed = now - a.rearedSince,
    total = nursery[a.species].minutes * 600;
  if (elapsed === total) return "成年";
  if (elapsed === subadult(a)) return "亞成年";
}
export function growth(a: Animal, now: number) {
  const remaining = youth(a, now),
    p = nursery[a.species];
  // Continuous transition: most linear growth precedes the final juvenile moult.
  const young = remaining * remaining * (3 - 2 * remaining);
  return {
    remaining,
    young,
    scale: 1 - (1 - p.size) * young,
    stage:
      remaining === 0
        ? now >= seniorAt(a)
          ? "老年"
          : "成年"
        : a.rearedSince !== undefined && now - a.rearedSince >= subadult(a)
          ? "亞成年"
          : "幼年",
    seconds: Math.ceil(remaining * p.minutes * 60 - 1e-8),
  };
}
// Keep space budgets on the legacy development curve. Apply inherited
// dimensions to the actor, camera, stride and contact geometry together.
export function visibleGrowth(a: import("./world.ts").World["animals"][number], now: number) {
  const shape = growth(a, now);
  if (a.parents?.traits) shape.scale *= stature(a.parents.traits.mass);
  return shape;
}
export function growthText(a: Animal, now: number) {
  const g = growth(a, now);
  return (
    g.stage +
    (g.remaining
      ? " · 成長 " +
        Math.floor((1 - g.remaining) * 100) +
        "% · 距成年 " +
        Math.floor(g.seconds / 60) +
        " 分 " +
        (g.seconds % 60) +
        " 秒（1×）"
      : "")
  );
}
export function proportions(rig: Skeleton, species: Species) {
  const p: Profile = nursery[species];
  const factors: Record<string, number> = {
    head: p.head,
    [p.fin
      ? "fan"
      : p.wing || isDenMammal(species) || isGrazer(species)
        ? "tail_1"
        : "tail1"]: p.tail,
  };
  if (isHadrosaur(species)) factors.crest = -.76;
  if (p.fin) for (const s of [1, -1]) factors["pectoral" + s] = p.fin;
  if (p.fin && (isPlesiosaur(species) || isMosasaur(species))) for (const s of [1,-1]) factors["pelvic"+s] = p.fin;
  if (p.wing) for (const s of ["L", "R"]) factors["wing_1_" + s] = p.wing;
  const nodes = Object.entries(factors).map(([name, delta]) => {
    const node = rig.bones.find((b) => b.name === name)?.getTransformNode();
    if (!node) throw Error("缺少育成骨骼 " + name);
    return { node, delta };
  });
  // Absolute scales after animation sampling avoid drift across pauses and LOD swaps.
  // A dorsal hinge points up in bind space. Shorten only its local
  // length so the leading edge, web width and root spacing are preserved.
  const dorsal = p.dorsal
    ? Array.from({ length: isPercid(species) ? 14 : 7 }, (_, i) => {
        const joint = rig.bones
          .find((b) => b.name === (i < 7 ? "dorsal_" : "soft_") + (i % 7))
          ?.getTransformNode();
        if (!joint) throw Error("缺少背鰭骨骼 " + i);
        return joint;
      })
    : [];
  const nose=isElephant(species) ? rig.bones.find(b=>b.name==="nose")!.getTransformNode()!:undefined;
  const tusks=isElephant(species)?["l","r"].map(side=>rig.bones.find(b=>b.name==="tusk_"+side)!.getTransformNode()!):[];
  const permanent=isBovid(species);
  const crown = permanent || isCervid(species)
    ? ["l", "r"].map((side) => {
        const node = rig.bones
          .find((b) => b.name === (permanent ? "horn_" : "antler_") + side)
          ?.getTransformNode();
        if (!node) throw Error("缺少枝角骨骼 " + side);
        return node;
      })
    : [];
  return (young: number, flare = 0, male = false, antler = 1) => {
    nose?.scaling.setAll(1/(1+p.head*young));
    for(const tusk of tusks) tusk.scaling.setAll(Math.max(.005,(1-1.14*young)*(male?1:species==="亞洲象"?.06:.78)));
    // Does lack antlers. These oryx and addax retain horns in both sexes.
    for (const node of crown)
      node.scaling.setAll(
        permanent
          ? Math.max(.001,(1-1.09*young)*(male ? 1 : .92))
          : male ? Math.max(0.001, (1 - young * 2.4)*antler) : 0.001,
      );
    for (const [i, joint] of dorsal.entries())
      joint.scaling.y =
        1 -
        (p.dorsal ?? 0) * young * (i < 7 ? 1 : 0.65) +
        flare * ((i % 7) / 6) ** 2;
    for (const { node, delta } of nodes) node.scaling.setAll(1 + young * delta);
  };
}
