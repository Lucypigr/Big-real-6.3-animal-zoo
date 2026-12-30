import { admission, type Party } from "./admission.ts";
import { comparableSpecies } from "./siteSpecies.ts";
import { intakeStudy, metrics, type IntakeReport } from "./intakeStudy.ts";
import type { Species, World } from "./world.ts";

function simulate(source: World, start: World, ids: Set<number>, cost: number) {
  let views = 0,
    newcomers = 0,
    tickets = 0;
  const sightings = start.land.map((c) => c.sightings ?? 0);
  const report = intakeStudy(start, undefined, (w) => {
    tickets = w.tickets - source.tickets;
    if (w.views === source.views + views) return;
    views = w.views - source.views;
    // A deck can complete at most one service per tick. Count its subject
    // only on checkout, never on approach or from a retained lastView.
    for (const [p, c] of w.land.entries()) {
      const count = c.sightings ?? 0;
      if (count > sightings[p] && c.lastView && ids.has(c.lastView.subject))
        newcomers++;
      sightings[p] = count;
    }
  });
  function health(cohort: IntakeReport["cohort"]) {
    return cohort.length
      ? { count: cohort.length, ...metrics({ ...report, cohort }) }
      : undefined;
  }
  return {
    cost,
    cash: report.cash,
    minCash: report.minCash,
    views,
    newcomers,
    tickets,
    resident: health(report.cohort.filter((a) => !ids.has(a.id))),
    incoming: health(report.cohort.filter((a) => ids.has(a.id))),
  };
}
export type SpeciesResult = ReturnType<typeof simulate>;
export type SpeciesRow = {
  species?: Species;
  result?: SpeciesResult;
  issue?: string;
};
export function studySpecies(
  w: World,
  original: Species,
  site: number,
  party: Party,
  emit: (row: SpeciesRow, total: number) => void,
) {
  const group = comparableSpecies(original);
  const total = 1 + group.length;
  emit({ result: simulate(w, w, new Set(), 0) }, total);
  for (const species of group) {
    const plan = admission(w, species, site, party);
    if (!plan.next) emit({ species, issue: plan.issue }, total);
    else
      emit(
        {
          species,
          result: simulate(
            w,
            plan.next,
            new Set(plan.added.map((a) => a.id)),
            plan.cost,
          ),
        },
        total,
      );
  }
}
