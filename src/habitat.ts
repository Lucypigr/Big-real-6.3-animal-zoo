import { talonMap } from "./dromaeosaurs.ts";
import { scrubMap } from "./ceratopsians.ts";
import { shoalsMap } from "./terrapins.ts";
import { cliffMap } from "./pterosaurs.ts";
import { pelagicMap } from "./ichthyosaurs.ts";
import { reefMap } from "./catsharks.ts";
import { den, burrows } from "./foxes.ts";
import { fossils, fern } from "./permian.ts";
import { percidMap } from "./school.ts";
import { grazers, pasture } from "./equids.ts";
import { stock } from "./school.ts";
import { near, x, z, type World, type Species } from "./world.ts";
import { center, step } from "./terrain.ts";
import type { marsh } from "./marsh.ts";

// Art direction for the enclosure margins. No gameplay habitat modifiers.
const profiles = {
  歐鯽: ["#75824a","#95815c",.64,.48],
  草魚: ["#547650","#8a8564",.71,.43],
  錦鯉: ["#578444", "#706958", 0.85, 0.33],
  ...fossils((n) => fern[n].bank),
  ...stock("bank"),
  ...percidMap((p) => p.bank),
  ...reefMap((p) => p.bank),
  ...cliffMap((p) => p.bank),
  ...shoalsMap((p) => p.bank),
  ...scrubMap((p) => p.bank),
  ...talonMap((p) => p.bank),
  ...pelagicMap((p) => p.bank),
  ...grazers((n) => pasture[n].bank),
  ...den((n) => burrows[n].bank),
  異齒龍: ["#90913c", "#aa704c", 0.55, 0.85],
  密西西比短吻鱷: ["#3e6656", "#3a393c", 1.06, 0.37],
  古巴鱷: ["#8a893e", "#695335", .94, .34],
  馬來長吻鱷: ["#3c6047", "#593c2b", 1.09, .42],
  澳洲淡水鱷: ["#82794a", "#674a33", 0.88, 0.31],
  灣鱷: ["#347543", "#544d37", 1.15, 0.39],
  黑鳶: ["#9c9c51", "#86715b", 0.65, 0.44],
  白腹海鵰: ["#568577", "#8b887b", 0.68, 0.76],
  哈斯特鷹: ["#3d7241", "#515b51", 1, 0.62],
} as const satisfies Record<Species, readonly [string, string, number, number]>;
function rgb(hex: string) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
}
export function habitats(w: World) {
  const map = new Map<number, Species>();
  // Flood from the earliest resident. Moving within a pen cannot shuffle its planting.
  for (const a of [...w.animals].sort((a, b) => a.id - b.id)) {
    const todo = [a.p];
    while (todo.length) {
      const p = todo.pop()!;
      if (map.has(p) || !["草地", "池塘", "食臺"].includes(w.land[p].type))
        continue;
      map.set(p, a.species);
      todo.push(...near(p, w));
    }
  }
  return map;
}
export type Patch = {
  u: number;
  v: number;
  r: number;
  tint: string;
  opacity?: number;
};
export function margins(
  w: World,
  map: Map<number, Species>,
  mesh: ReturnType<typeof marsh>,
) {
  const { positions, indices, colors, ends } = mesh;
  const patches: Patch[] = [];
  const distant = new Map<number, number[]>();
  const point = (a: number, y: number, b: number, c: number[], k: number) => {
    positions.push(a, y, b);
    colors.push(c[0] * k, c[1] * k, c[2] * k, 1);
    return positions.length / 3 - 1;
  };
  for (const [p, cell] of w.land.entries()) {
    if (cell.type !== "圍欄" || (w.watch?.incident?.door === p &&
        w.watch.incident.stage !== "返回" && w.watch.sluice?.door !== p)) continue;
    for (const d of near(p, w)) {
      const species = map.get(d);
      if (!species || cell.h !== w.land[d].h || w.land[d].type === "食臺")
        continue;
      const [leaf, stone, growth, relief] = profiles[species],
        foliage = rgb(leaf),
        mineral = rgb(stone);
      const dx = x(d) - x(p),
        dz = z(d) - z(p),
        base = cell.h * step;
      let seed = Math.imul(1597334677, p * 257 + d);
      const random = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      const u = center(x(p)),
        v = center(z(p));
      // Confine solid outcrops to the non-traversable fence strip.
      const wet = w.land[d].type === "池塘";
      const height = 0.4 + random() * 0.74;
      function rock(a: number, b: number, r: number) {
        const h = r * (0.3 + relief) * (0.48 + random() * 0.72);
        const tilt = random() * 0.55 - 0.275;
        const radii = Array.from(
          { length: 8 },
          () => r * (0.77 + random() * 0.3),
        );
        const first = positions.length / 3;
        const light = 0.72 + random() * 0.48;
        for (const [ring, scale, rise] of [
          [0, 1, -0.12],
          [1, 0.94, 0.48],
          [2, 0.72, 0.88],
          [3, 0.31, 0.96],
        ]) {
          for (let j = 0; j < 8; j++) {
            const theta = (j * Math.PI) / 4 + 0.11 * ring;
            const span = radii[j] * scale;
            const along = span * Math.cos(theta),
              across = span * Math.sin(theta) * 0.73;
            const id = point(
              a - dz * along + dx * across,
              base +
                h * (rise + 0.15 * (random() - 0.5)) +
                tilt * along * rise -
                0.047,
              b + dx * along + dz * across,
              mineral,
              light * (0.43 + ring * 0.27 + 0.21 * random()),
            );
            const next = j === 7 ? id - 7 : id + 1;
            if (ring) indices.push(id - 8, next, id, id - 8, next - 8, next);
            if (ring === 3 && j >= 2) indices.push(first + 24, id - 1, id);
          }
        }
        const far: number[] = [];
        for (let j = 0; j < 8; j += 2) {
          const k = first + j,
            n = first + ((j + 2) % 8);
          far.push(k, n + 16, k + 16, k, n, n + 16);
        }
        far.push(
          first + 16,
          first + 18,
          first + 20,
          first + 16,
          first + 20,
          first + 22,
        );
        distant.set(ends.length, far);
        patches.push({ u: a, v: b, r: r * 1.8, tint: "36,32,28" });
        ends.push(indices.length);
      }
      const anchor = random() * 1.2 - 0.6;
      for (let i = 0; i < 3; i++) {
        const lateral = anchor + (i === 0 ? 0 : i === 1 ? -0.67 : 0.67);
        const inset = 0.65 + 0.19 * random();
        rock(
          u + dx * inset + dz * lateral,
          v + dz * inset + dx * lateral,
          (i ? 0.26 : 0.52) * height * (0.6 + relief),
        );
      }
      for (let j = 0; j < 6; j++) {
        const t = (j + random()) * 0.49 - 1.47;
        const depth = 0.42 + random() * (wet ? 0.67 : 0.98);
        const a = u + dx * depth + dz * t,
          b = v + dz * depth + dx * t;
        const size = growth * (0.45 + random() * 0.76) * height;
        const broad = growth > 0.8;
        const tone = 0.72 + random() * 0.41;
        patches.push({
          u: a,
          v: b,
          r: 0.63 + size * 0.78,
          tint: broad ? "31,79,35" : "92,99,38",
        });
        const far: number[] = [];
        distant.set(ends.length, far);
        for (let k = 0; k < 10; k++) {
          const start = positions.length / 3;
          const angle = k * 2.4 + random() * 0.46,
            ax = Math.cos(angle),
            az = Math.sin(angle);
          const length = size * (0.55 + random() * 0.65),
            reach = 0.25 + random() * 0.41;
          const width = (broad ? 0.113 : 0.047) * (0.5 + size * 0.62);
          const bend = 0.25 + random() * 0.47;
          // Eight folded leaves per clump. Retain all ten seed draws so
          // subsequent rock and plant locations stay fixed in existing parks.
          if (k >= 8) continue;
          const tint = [
            foliage[0] * 1.28,
            foliage[1] * 1.14,
            foliage[2] * 0.87,
          ];
          for (const f of [0, 0.38, 0.73, 1]) {
            const spread = reach * (0.14 + 0.88 * f * f);
            const y = base - 0.045 + length * f * (1.82 - bend * 1.95 * f);
            const w = width * Math.pow(Math.sin(f * Math.PI), 0.67);
            const twist = Math.sin(angle + f * 2) * 0.47;
            for (const side of f === 0 || f === 1 ? [0] : [-1, 0, 1]) {
              const midrib = side === 0;
              point(
                a + ax * spread + side * az * w,
                y + w * (side * twist + (midrib ? 0.24 : 0)),
                b + az * spread - side * ax * w,
                tint,
                tone *
                  (0.36 + 0.94 * f) *
                  (midrib ? 1.34 : side === 1 ? 0.87 : 0.7),
              );
            }
          }
          for (const i of [
            0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 5, 2, 5, 3, 3, 5, 6, 4, 7, 5, 5, 7,
            6,
          ])
            indices.push(start + i);
          if (k % 2 === 0)
            far.push(
              start,
              start + 4,
              start + 6,
              start + 4,
              start + 7,
              start + 6,
            );
        }
        ends.push(indices.length);
      }
    }
  }
  return { patches, distant };
}

// Multipliers for the existing grass scan. Pair broad substrate colour with
// narrower deposits, leaving the ground's fine normals and litter intact.
const soil = {
  歐鯽: ["176,191,115","232,208,143"],
  草魚: ["119,182,98","203,195,116"],
  錦鯉: ["152,209,96", "235,205,111"],
  ...fossils((n) => fern[n].soil),
  ...stock("soil"),
  ...percidMap((p) => p.soil),
  ...reefMap((p) => p.soil),
  ...cliffMap((p) => p.soil),
  ...shoalsMap((p) => p.soil),
  ...scrubMap((p) => p.soil),
  ...talonMap((p) => p.soil),
  ...pelagicMap((p) => p.soil),
  ...grazers((n) => pasture[n].soil),
  ...den((n) => burrows[n].soil),
  異齒龍: ["255,170,83", "239,119,62"],
  密西西比短吻鱷: ["107,171,137", "85,132,110"],
  古巴鱷: ["181,168,82", "160,135,71"],
  馬來長吻鱷: ["95,153,103", "89,114,86"],
  澳洲淡水鱷: ["178,172,105", "162,127,83"],
  灣鱷: ["91,190,92", "100,140,92"],
  黑鳶: ["249,221,93", "200,187,72"],
  白腹海鵰: ["197,222,210", "154,198,166"],
  哈斯特鷹: ["119,196,80", "74,151,91"],
} as const satisfies Record<Species, readonly [string, string]>;

export function substrate(land: World["land"], p: number, species: Species) {
  if (land[p].type !== "草地") return;
  const wet = near(p, land).some(
    (q) => land[q].type === "池塘" && land[q].h === land[p].h,
  );
  const [base, fleck] = soil[species];
  return { base, fleck, wet };
}
