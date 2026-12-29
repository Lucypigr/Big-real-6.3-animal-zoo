import { isSauropod } from "./sauropods.ts";
import { isDromaeosaur } from "./dromaeosaurs.ts";
import { isBeakedGrazer } from "./ceratopsians.ts";
import { isPterosaur } from "./pterosaurs.ts";
import { synapsid } from "./permian.ts";
import { catalog, type World, type Species } from "./world.ts";
import { ease, angleDelta } from "./motion.ts";

type Animal = World["animals"][number];
function chapter(species: Species) {
  if (isSauropod(species) || species === "長毛象" || species === "洞熊" || synapsid(species) || isDromaeosaur(species) || isBeakedGrazer(species) || species === "哈斯特鷹" || isPterosaur(species)) return "史前復育";
  switch (catalog[species].domain) {
    case "水生":
      return "水下世界";
    case "兩棲":
      return "水岸之間";
    case "飛行":
      return "飛羽觀察";
    default:
      return "草地生活";
  }
}
// Pick a single representative per species. Lead with different habitats
// even if a player bought a whole school or herd before their first bird.
export function itinerary(animals: readonly Animal[]) {
  const seen = new Set<Species>(),
    chapters = new Set<string>();
  const first: Animal[] = [],
    rest: Animal[] = [];
  for (const a of animals) {
    if (seen.has(a.species)) continue;
    seen.add(a.species);
    const label = chapter(a.species);
    (chapters.has(label) ? rest : first).push(a);
    chapters.add(label);
  }
  return [...first, ...rest].map((a) => ({
    id: a.id,
    species: a.species,
    label: chapter(a.species),
  }));
}
export type Shot = {
  id: number;
  reduced: boolean;
  progress: number;
  azimuth: number;
  approach: number;
  portrait: number;
  fade: number;
};
export function shotAt(id: number, progress: number, reduced: boolean): Shot {
  const u = Math.max(0, Math.min(1, progress));
  const approach = ease(u / 0.32);
  // Hold on the whole animal before easing toward the eye. The close-up
  // ends before the next cut, so manual tracking can resume at either end.
  const portrait = id ? ease((u - 0.43) / 0.21) * ease((0.98 - u) / 0.16) : 0;
  return {
    id,
    reduced,
    progress: u,
    azimuth: reduced ? 0 : (ease(u) - 0.5) * (id ? 0.62 : 0.18),
    approach: reduced ? 1 : approach,
    portrait: reduced ? 0 : portrait,
    fade: reduced ? 0 : 1 - ease(Math.min(u, 1 - u) / (id ? 0.045 : 0.09)),
  };
}
export function tour(animals: readonly Animal[], reduced = false) {
  const subjects = itinerary(animals);
  let index = 0,
    elapsed = 0;
  const duration = () => (index ? 13000 : 5200);
  const frame = () =>
    shotAt(subjects[index - 1]?.id ?? 0, elapsed / duration(), reduced);
  return {
    subjects,
    get index() {
      return index;
    },
    frame,
    next() {
      elapsed = 0;
      return ++index <= subjects.length;
    },
    advance(dt: number) {
      // Hidden tabs and slow shader uploads cannot skip a whole scene.
      elapsed += Math.min(250, Math.max(0, dt));
      return elapsed < duration();
    },
  };
}
// Track the selected cheek along the short arc without snapping to the
// opposite flank at a turn. Limit yaw speed independently of game speed.
export function guideAngle(previous: number, heading: number, dt: number) {
  const delta = angleDelta(previous, heading);
  const limit = Math.min(0.25, Math.max(0, dt / 1000)) * 0.82;
  return previous + Math.max(-limit, Math.min(limit, delta));
}
