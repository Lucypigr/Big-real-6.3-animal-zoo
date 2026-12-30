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
import { x, z, type World, type Species } from "./world.ts";
import { center, soil } from "./terrain.ts";
import type { coast } from "./coast.ts";
import type { Patch } from "./habitat.ts";

// Leaf-tip RGB, height and dry stem fraction. Litter and blade colour
// share the same seed so the ground keeps its pattern beyond grass range.
const palette = {
  密西西比短吻鱷: [87, 137, 75, 0.24, 0.095],
  古巴鱷: [153,148,66,.23,.081],
  馬來長吻鱷: [76,125,73,.25,.112],
  澳洲淡水鱷: [152, 162, 85, 0.22, 0.083],
  灣鱷: [112, 161, 68, 0.23, 0.09],
  ...grazers((n) => pasture[n].grass),
  ...den((n) => burrows[n].grass),
  異齒龍: [177, 156, 71, 0.16, 0.42],
  黑鳶: [166, 169, 78, 0.15, 0.31],
  白腹海鵰: [126, 161, 104, 0.14, 0.17],
  哈斯特鷹: [97, 148, 79, 0.19, 0.14],
  歐鯽: [134,157,72,.23,.22],
  草魚: [99,152,71,.25,.24],
  錦鯉: [119, 162, 66, 0.22, 0.17],
  ...fossils((n) => fern[n].grass),
  ...stock("grass"),
  ...percidMap((p) => p.grass),
  ...reefMap((p) => p.grass),
  ...cliffMap((p) => p.grass),
  ...shoalsMap((p) => p.grass),
  ...scrubMap((p) => p.grass),
  ...talonMap((p) => p.grass),
  ...pelagicMap((p) => p.grass),
} satisfies Record<Species, number[]>;

export function meadow(
  land: World["land"],
  zones: Map<number, Species>,
  shift: ReturnType<typeof coast>["shift"],
  sites?: World["enrichment"],
) {
  // Size buffers once per rebuild. Empty parcels only need sparse tufts.
  const blades = land.reduce(
    (n, c, p) =>
      n +
      (sites?.[p]?.kind === "曬背石灘" || (c.type !== "草地" && c.type !== "林木") ? 0 : zones.has(p) ? 144 : 30),
    0,
  );
  const positions = new Float32Array(blades * 15),
    normals = new Float32Array(blades * 15),
    colors = new Float32Array(blades * 20),
    indices =
      blades * 5 > 65535
        ? new Uint32Array(blades * 9)
        : new Uint16Array(blades * 9),
    ends: number[] = [],
    cells: number[] = [];
  let vertex = 0,
    index = 0;
  const sections = [
    [0, -0.38, 0.38],
    [0, 0.38, 0.38],
    [0.48, -1, 0.67],
    [0.48, 1, 0.98],
    [1, 0, 1.18],
  ];
  const patches: Patch[] = [];
  land.forEach(({ type, h }, p) => {
    if (sites?.[p]?.kind === "曬背石灘") return;
    if (type !== "草地" && type !== "林木") return;
    let seed = Math.imul(p + 11, 1597334677);
    const rnd = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const species = zones.get(p);
    const wood=land[p].wood;
    const cover=land[p].surface;
    const coverHeight=!cover?1:cover.endsWith("苔地")?.76:cover.startsWith("薄")?.68:cover==="砂礫"?.24:.39;
    const [r, g, b, size, dry] = wood==="針葉"
      ? [103,133,74,.14,.57]
      : wood==="闊葉" ? [114,156,68,.24,.32] : species
      ? palette[species]
      : [144, 172, 70, 0.21, 0.2];

    for (let i = 0; i < (species ? 18 : 5); i++) {
      const a = rnd() * 6.283,
        radius = 0.38 + rnd() * 0.89;
      const dx = Math.cos(a) * radius,
        dz = Math.sin(a) * radius;
      const [u, v] = shift(center(x(p)) + dx, center(z(p)) + dz);
      const straw = rnd() < dry;
      const tint = straw ? [208, 167, 91] : [r, g, b];
      const extent = 0.19 + 0.21 * rnd();
      if (i < (species ? 5 : 2))
        patches.push({
          u,
          v,
          r: extent * 1.75,
          opacity: 0.25,
          tint: wood==="針葉" ? "97,69,40" : wood==="闊葉" ? "66,94,33" : straw ? "217,160,77" : "51,142,43",
        });
      // Root shade shares the terrain atlas. Avoid a separate decal per tuft.
      if (species)
        patches.push({
          u,
          v,
          r: extent * 0.55,
          opacity: 0.34,
          tint: "40,58,21",
        });
      // Short grazed runs along the two axes between neighbouring tile centres.
      const height =
        size * coverHeight *
        (0.67 + 0.72 * rnd()) *
        (species
          ? Math.min(1, 0.55 + Math.min(Math.abs(dx), Math.abs(dz)) * 1.65)
          : 1);
      const count = species ? 8 : 6;
      for (let j = 0; j < count; j++) {
        const angle = a + j * 2.4,
          sx = Math.cos(angle),
          sz = Math.sin(angle);
        // Most stems converge near the crown, with a few runners farther out.
        const scatter = rnd() * extent * (j % 4 === 0 ? 0.72 : 0.14);
        const [px, pz] = shift(
          center(x(p)) + Math.max(-1.42, Math.min(1.42, dx + sx * scatter)),
          center(z(p)) + Math.max(-1.42, Math.min(1.42, dz + sz * scatter)),
        );
        const base = soil(land, px, pz);
        const length = height * (0.55 + rnd() * 0.6);
        const width =
          Math.min(length * 0.072, 0.0055 + rnd() * 0.0055) *
          (straw ? 0.65 : 1);
        const bow = length * (0.3 + 0.65 * rnd());
        const tone = (0.78 + 0.39 * rnd()) / 255;
        const k = vertex;
        for (const [t, side, light] of sections) {
          const p3 = vertex * 3,
            p4 = vertex * 4;
          positions[p3] =
            px + sx * bow * t * t - sz * width * side + length * 0.12 * t;
          positions[p3 + 1] = base + (t ? length * t : -0.013);
          positions[p3 + 2] = pz + sz * bow * t * t + sx * width * side;
          // Twist the reflected light across the midrib as the blade bends.
          const tilt = 0.53 - 0.32 * t,
            roll = 0.36 * side;
          normals[p3] = sx * tilt - sz * roll;
          normals[p3 + 1] = Math.sqrt(1 - tilt * tilt - roll * roll);
          normals[p3 + 2] = sz * tilt + sx * roll;
          colors[p4] = tint[0] * tone * light;
          colors[p4 + 1] = tint[1] * tone * light;
          colors[p4 + 2] = tint[2] * tone * light;
          colors[p4 + 3] = 1;
          vertex++;
        }
        indices.set(
          [k, k + 1, k + 2, k + 2, k + 1, k + 3, k + 2, k + 3, k + 4],
          index,
        );
        index += 9;
      }
    }
    ends.push(index);
    cells.push(p);
  });
  return { positions, indices, normals, colors, ends, patches, cells };
}
