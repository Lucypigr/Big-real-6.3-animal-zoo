import { assess } from "../src/welfare.ts";
import { demo, tick, catalog } from "../src/world.ts";
import { care } from "../src/care.ts";
import { admission } from "../src/admission.ts";
import { compareIntake, metrics, compareRows } from "../src/intakeStudy.ts";
import { rigContracts } from "../src/fauna.ts";
const rows = [];
for (const { species, family } of rigContracts.values()) {
  const w = demo(species);
  while (w.cash < catalog[species].cost * 2 && w.time < 3600) tick(w);
  const start = w.animals[0];
  const candidates = [...care(w, start).cells].filter(
    (p) => w.land[p].type !== "食臺" && !w.animals.some((a) => a.p === p),
  );
  let plan;
  for (const p of candidates) {
    plan = admission(w, species, p, "一對");
    if (plan.next || plan.issue.includes("資金")) break;
  }
  if (!plan?.next) {
    rows.push({ species, family, at: w.time, issue: plan?.issue ?? "無空位" });
    continue;
  }
  const { base, selected, options } = compareIntake(
    w,
    species,
    plan.places[0],
    "一對",
  );
  const best = [selected, ...options].sort(compareRows)[0];
  const brief = (r) => {
    const m = metrics(r);
    return { ...m, low: +m.low.toFixed(1) };
  };
  const { space, reserved } = assess(plan.next, plan.added[0]);
  const row = {
    space,
    reserved,
    species,
    family,
    at: w.time,
    sites: selected.places,
    base: brief(base),
    current: brief(selected),
    alternatives: options.length,
    bestSites: best.places,
    best: brief(best),
  };
  if (best !== selected && row.best.low > row.current.low)
    console.error(JSON.stringify(row));
  rows.push(row);
}
console.log(JSON.stringify(rows, null, 2));
