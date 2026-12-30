import { allocate } from "./finance.ts";
import { trialFee, trialTicks, sectionFor } from "./strata.ts";
import { catalog, type Species } from "./fauna.ts";
import { gate, type World } from "./world.ts";
import { supplied } from "./utilities.ts";

export const sites = [
  {
    name: "赤杉谷",
    domain: "陸地",
    note: "乾涸的古河道穿過紅砂岩。谷底留著成排足印。",
    events: [
      ["夜雨沖開了標記溝。隊員在下游撿到兩枚編號牌。", "重設標樁", "繞上高灘"],
      [
        "裂隙旁的岩塊開始鬆動，隊長讓全員退到警戒線外。",
        "架設護網",
        "改走西坡",
      ],
    ],
  },
  {
    name: "風帆嶺",
    domain: "飛行",
    note: "山口有薄層頁岩，巡山員曾在背風面發現翼形壓痕。",
    events: [
      ["強風掀開了遮棚，露出一片薄如紙的岩層。", "加固遮棚", "等風勢轉弱"],
      ["稜線起霧。探路員只能看見前三座石塔。", "架設引導繩", "改走林道"],
    ],
  },
  {
    name: "潮痕灣",
    domain: "水生",
    note: "落潮後，灰藍色的石灰岩平台浮出海面，可見成片貝殼印。",
    events: [
      ["漲潮提早封住東側礁道，隊員都已撤到平台。", "架設浮橋", "等下一次退潮"],
      [
        "海浪濺濕了運輸箱，尚未裝箱的岩片留在高處。",
        "換防水箱",
        "移至岩棚晾乾",
      ],
    ],
  },
] as const;
export type Dig = {
  site: number;
  half: number;
  decision?: "裝備" | "繞行" | "試掘";
  row?: number;
  wait: number;
};
export type DigRecord = {
  site: number;
  attempt: number;
  species: Species;
  at: number;
  decision: "裝備" | "繞行" | "試掘";
  row?: number;
  found: boolean;
};
export const isSite = (i: number) =>
  Number.isSafeInteger(i) && i >= 0 && i < sites.length;
export const odds = (n: Species, i: number, equipped: boolean) =>
  (catalog[n].domain === sites[i].domain ? 85 : 75) + (equipped ? 8 : 0);
export const eventFor = (seed: number, attempt: number, i: number) =>
  sites[i].events[(seed + attempt + i) % 2];
export function pending(w: World) {
  const c = w.institute?.current,
    d = c?.dig;
  return !!(
    d &&
    !d.decision &&
    c?.due !== undefined &&
    c.due - w.time <= d.half
  );
}
export function successLimit(
  n: Species,
  seed: number,
  attempt: number,
  d: Pick<Dig, "site" | "decision" | "row">,
) {
  const base = odds(n, d.site, d.decision === "裝備");
  if (d.decision !== "試掘") return base;
  return base + (sectionFor(seed, attempt, d.site).answer === d.row ? 12 : -5);
}
const validRow = (row: number | undefined) =>
  row !== undefined && Number.isInteger(row) && row >= 0 && row < 3;
export function trialDig(w: World, row: number) {
  const s = w.institute,
    d = s?.current?.dig;
  if (!s || !d || !pending(w)) return "目前沒有待處理的現場事件";
  if (!validRow(row)) return "請選擇剖面上的岩層";
  if (!supplied(w, gate)) return "請先恢復研究站供電與供水";
  if (w.cash < trialFee) return "試掘經費不足，可改用裝備或繞行";
  w.cash -= trialFee;
  w.spent += trialFee;
  allocate(w, "research", trialFee);
  d.decision = "試掘";
  d.row = row;
  d.wait = trialTicks;
  return "";
}
export function respondDig(w: World, choice: "裝備" | "繞行") {
  const s = w.institute,
    d = s?.current?.dig;
  if (!s || !d || !pending(w)) return "目前沒有待處理的現場事件";
  if (!supplied(w, gate)) return "請先恢復研究站供電與供水";
  if (choice === "裝備") {
    if (s.materials < 1) return "耗材不足，可補貨或改採備案";
    s.materials--;
  } else if (choice === "繞行") d.wait = 40;
  else return "請確認選項";
  d.decision = choice;
  return "";
}
// Called after the clock advances. Freeze the remaining work at the midpoint,
// including when the player changes tabs, parks or saves the game.
export function holdDig(w: World) {
  const c = w.institute!.current!,
    d = c.dig!;
  if (!d.decision) return c.due! - w.time < d.half;
  if (!d.wait) return false;
  d.wait--;
  return true;
}
export function validDig(w: World, extinct: (n: Species) => boolean) {
  const s = w.institute!,
    a = s.current,
    d = a?.dig;
  if (d !== undefined) {
    if (
      !d ||
      !a ||
      a.phase !== "發掘" ||
      a.careful ||
      a.due === undefined ||
      !isSite(d.site) ||
      !Number.isSafeInteger(d.half) ||
      ![60, 45, 30, 23].includes(d.half) ||
      !Number.isSafeInteger(d.wait) ||
      d.wait < 0 ||
      d.wait >
        (d.decision === "試掘" ? trialTicks : d.decision === "繞行" ? 40 : 0) ||
      (d.decision === "試掘" ? !validRow(d.row) : d.row !== undefined) ||
      (d.decision !== undefined &&
        d.decision !== "裝備" &&
        d.decision !== "繞行" &&
        d.decision !== "試掘")
    )
      return false;
    const left = a.due - w.time;
    if (
      d.decision === undefined
        ? left < d.half || left > d.half * 2
        : left > d.half || (d.wait && left !== d.half)
    )
      return false;
  }
  const log = s.digs;
  if (log === undefined) return true;
  if (!Array.isArray(log) || !log.length || log.length > 6) return false;
  let attempt = 0,
    at = -1;
  for (const r of log) {
    if (
      !r ||
      !isSite(r.site) ||
      !Number.isSafeInteger(r.attempt) ||
      r.attempt <= attempt ||
      r.attempt > s.attempts ||
      (a?.due !== undefined && r.attempt === s.attempts) ||
      !Number.isSafeInteger(r.at) ||
      r.at <= at ||
      r.at > w.time ||
      typeof r.species !== "string" ||
      !Object.hasOwn(catalog, r.species) ||
      !extinct(r.species) ||
      (r.decision === "試掘" ? !validRow(r.row) : r.row !== undefined) ||
      (r.decision !== "裝備" &&
        r.decision !== "繞行" &&
        r.decision !== "試掘") ||
      typeof r.found !== "boolean"
    )
      return false;
    attempt = r.attempt;
    at = r.at;
  }
  return true;
}
