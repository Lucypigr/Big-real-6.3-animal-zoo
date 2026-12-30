import { trialTrays } from "../src/rearing.ts";
import { demo } from "../src/world.ts";
import { readFileSync } from "node:fs";
const rows = [];
for (const r of JSON.parse(readFileSync("docs/rearing-0273.json"))) {
  if (r.warning?.hunger > 90 && r.warning.stock > 0 && !r.gap) {
    const trial = trialTrays(demo(r.species), 1, 2);
    rows.push({ species: r.species, before: r.minHealth, trial });
    console.error(r.species, trial);
  }
}
console.log(JSON.stringify(rows, null, 2));
