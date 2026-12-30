import { admission, type Party } from "./admission.ts";
import { rigContract, rigContracts, catalog, type Species } from "./fauna.ts";
import type { World } from "./world.ts";
import { targets } from "./welfare.ts";

// Compare only the starting layout. An expansion or split placement belongs
// to one quote, and must never be carried over to a different species.
export function siteSpecies(
  w: World,
  original: Species,
  site: number,
  party: Party,
) {
  return comparableSpecies(original).map((species) => {
    const plan = admission(w, species, site, party);
    const model = catalog[species];
    const title =
      species +
      " · " +
      model.length +
      " m · 每隻 " +
      targets[species].area +
      " 格";
    if (!plan.next) return { species, title, issue: plan.issue };
    return { species, title, cost: plan.cost, lines: plan.lines.slice(1) };
  });
}

export function comparableSpecies(original: Species) {
  const family = rigContract(catalog[original].asset).family;
  const group = [original];
  for (const entry of rigContracts.values()) {
    if (entry.family === family && entry.species !== original)
      group.push(entry.species);
  }
  return group;
}
