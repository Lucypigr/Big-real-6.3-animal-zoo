import { edit, catalog, type World } from "./world.ts";
import { assess } from "./welfare.ts";
import { recordAdmission } from "./institute.ts";

// Validate on a copy. The institute already paid the acquisition costs.
// A failed placement must consume neither a case nor an ID.
export function receive(w: World, p: number) {
  const station = w.institute,
    c = station?.current;
  if (!station || !c || c.phase !== "可安置") return "請先完成檢疫";
  if (c.sponsor !== undefined) return "聯合保育個體僅能放歸或轉送保護區";
  if (w.animals.length >= 225) return "園區已滿";
  const draft = structuredClone(w);
  draft.cash = Math.max(0, w.cash) + catalog[c.species].cost;
  const reason = edit(draft, p, c.species, true);
  if (reason) return reason;
  const a = draft.animals.at(-1)!;
  const report = assess(draft, a);
  if (report.boundary.length) return "請先封閉棲地，避免通往園界";
  if (!report.info.stock || !report.info.water)
    return "請先接通有庫存的食臺與飲水點";
  if (report.space < report.reserved)
    return "成年及繁育需預留 " + report.reserved + " 格";
  const problem = report.rows.find(
    ([label, , ok]) => !ok && label !== "同種同伴",
  );
  if (problem) return "請改善" + problem[0] + " · " + problem[1];
  w.animals.push(a);
  w.next = draft.next;
  recordAdmission(station, c.species, a.id);
  return "";
}
