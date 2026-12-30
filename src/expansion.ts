import { width, tileAt, shiftTile, near } from "./board.ts";
import {
  demo,
  edit,
  gate,
  route,
  invalidate,
  type World,
  type Tool,
} from "./world.ts";
import { toggleClerk } from "./gift.ts";
import { capital } from "./expedition.ts";
import { compareAccess } from "./brush.ts";
import { stopsOf } from "./multistop.ts";
import { layLine, operate } from "./transport.ts";
import { naturalTree } from "./woodland.ts";

export function expandPark(w: World) {
  const n = width(w) + 15;
  if (n > 45) throw Error("已達園界");
  const next = structuredClone(w);
  while (next.land.length < n * n)
    next.land.push({ type: "草地", h: 0, stock: 0, queue: [], service: 0 });
  return next;
}
export const venue = (t: string) =>
  ["茶屋", "禮品店", "驛站", "觀景臺"].includes(t);
export const directions = ["南", "西", "北", "東"];
export function door(p: number, turn: number) {
  return shiftTile(p, [0, -1, 0, 1][turn], [-1, 0, 1, 0][turn]);
}
const road = (w: World, q: number) =>
  ["步道", "入口"].includes(w.land[q]?.type);
export function validLots(w: World) {
  return w.land.every((c, p) => {
    if (c.wingOf !== undefined)
      return (
        Number.isInteger(c.wingOf) &&
        c.type === "草地" &&
        !c.bush &&
        !c.surface &&
        !w.enrichment?.[p] &&
        c.front === undefined &&
        c.rear === undefined &&
        (w.land[c.wingOf]?.rear === p ||
          w.shelters?.sites[c.wingOf]?.lot===p ||
          (w.vet?.clinic?.pharmacy?.site===p && w.vet.clinic.site===c.wingOf) ||
          (w.boat?.line?.pavilion===p && w.boat.line.stop===c.wingOf))
      );
    if (c.front === undefined) {
      if(c.rear===undefined)return true;
      const l=w.transport?.line;
      return c.type==="步道" && !!l && Array.isArray(l.track) &&
        (l.stops===undefined||Array.isArray(l.stops)) && stopsOf(l).includes(p) &&
        near(p,w).includes(c.rear) && w.land[c.rear].wingOf===p && w.land[c.rear].h===c.h;
    }
    if (c.house && door(p, c.house.turn) !== c.front) return false;
    const q = c.front,
      r = c.rear;
    return (
      venue(c.type) &&
      near(p, w).includes(q) &&
      road(w, q) &&
      Math.abs(c.h - w.land[q].h) <= 1 &&
      (r === undefined ||
        (near(p, w).includes(r) &&
          w.land[r].wingOf === p &&
          w.land[r].h === c.h &&
          directions.some(
            (_, i) => door(p, i) === q && door(p, (i + 2) % 4) === r,
          )))
    );
  });
}
export function lotError(
  w: World,
  p: number,
  t: Tool,
  turn: number,
  deep: boolean,
) {
  const q = door(p, turn),
    r = door(p, (turn + 2) % 4),
    b = w.land[r],
    c = w.land[p];
  if (!venue(t) || !c || c.type !== "草地" || c.wingOf !== undefined)
    return "請選建築以外的空地";
  if (!road(w, q) || Math.abs(w.land[q].h - c.h) > 1)
    return directions[turn] + "側入口須接平緩步道，請旋轉或先鋪路";
  if (!route(w, gate, false, (d) => d === q)) return "門前步道尚未連回園區入口";
  if (
    deep &&
    (!b ||
      b.h !== c.h ||
      b.type !== "草地" ||
      b.wingOf !== undefined ||
      b.bush ||
      b.surface ||
      w.enrichment?.[r])
  )
    return "後方需要一格同高空地，可改用單格";
  return "";
}
export function planLot(
  w: World,
  p: number,
  t: Tool,
  turn: number,
  deep: boolean,
) {
  const reason = lotError(w, p, t, turn, deep);
  if (reason) return { error: reason };
  const r = door(p, (turn + 2) % 4),
    next = structuredClone(w);
  // Exercise the normal animal, excavation and construction locks on the rear cell too.
  if (deep) {
    const probe = structuredClone(w);
    const blocked = edit(probe, r, "圍欄");
    if (blocked) return { error: "後方 · " + blocked };
    next.land[r].wingOf = p;
    if (naturalTree(w, r)) next.land[r].clearedOak = true;
  }
  const error = edit(next, p, t);
  if (error) return { error };
  const c = next.land[p];
  c.front = door(p, turn);
  if (deep) c.rear = r;
  const world = structuredClone(next);
  const issue = compareAccess(w, world);
  return issue ? { error: issue } : { world, error: "" };
}

// Existing operations panels keep references to the live world.
export function roadside(w: World, p: number, t: "茶屋" | "禮品店" | "驛站") {
  const turn = directions.findIndex((_, i) => !lotError(w, p, t, i, false));
  if (turn < 0) return "請選連通入口的步道旁空地";
  const error = edit(w, p, t);
  if (error) return error;
  w.land[p].front = door(p, turn);
  invalidate(w, p);
  return "";
}
export function largePark() {
  let w = expandPark(demo());
  w.expedition = {
    version: 1,
    mode: "沙盒",
    stage: 0,
    region: 0,
    seed: 497,
    rules: ["創作資金"],
    history: [],
    best: 0,
  };
  w.cash += capital(w.expedition) - capital();
  const put = (i: number, j: number, t: Tool) => {
    const error = edit(w, tileAt(i, j), t);
    if (error) throw Error([i, j, t, error].join(" "));
  };
  const lot = (i: number, j: number, t: Tool, d: number) => {
    const plan = planLot(w, tileAt(i, j), t, d, t !== "觀景臺");
    if (!plan.world) throw Error([i, j, t, plan.error].join(" "));
    w = plan.world;
  };
  // The older display garden had a shared arcade. Lay the bypass before
  // closing its shop and deck to through traffic in this new scenario.
  for (let i = 6; i >= 4; i--) put(i, 2, "步道");
  for (const i of [5, 7]) w.land[tileAt(i, 3)].front = tileAt(i, 2);
  w = structuredClone(w);
  for (let i = 8; i <= 27; i++) put(i, 2, "步道");
  for (let j = 3; j <= 22; j++) put(15, j, "步道");
  for (let i = 16; i <= 27; i++) put(i, 14, "步道");
  for (let j = 3; j < 14; j++) put(27, j, "步道");
  for (let i = 18; i <= 25; i++)
    for (let j = 5; j <= 12; j++)
      if (i === 18 || i === 25 || j === 5 || j === 12)
        put(i, j, i === 19 && j === 5 ? "工作門" : "圍欄");
  put(19, 3, "員工道");
  put(19, 4, "員工道");
  put(19, 6, "食臺");
  for (let i = 22; i <= 23; i++) for (let j = 8; j <= 9; j++) put(i, j, "池塘");
  put(20, 7, "赤狐");
  lot(21, 3, "茶屋", 0);
  lot(13, 3, "禮品店", 0);
  lot(16, 7, "觀景臺", 1);
  lot(22, 13, "觀景臺", 2);
  lot(16, 17, "驛站", 1);
  // A low wooded ridge shelters the wetland beyond the north walk.
  for (let i = 2; i < 28; i++)
    for (let j = 16; j < 29; j++) {
      const ridge =
        ((i - 7) / 5.7) ** 2 + ((j - 22 + 0.9 * Math.sin(i)) / 5) ** 2;
      if (ridge < 1) put(i, j, "升高");
      if (ridge < 0.36) put(i, j, "升高");
      if (((i - 22) / 4.5) ** 2 + ((j - 22 + Math.sin(i * 0.7)) / 2.6) ** 2 < 1)
        put(i, j, "池塘");
    }
  const error = layLine(w, tileAt(9, 2), tileAt(15, 2));
  if (typeof error === "string" && error) throw Error(error);
  const why = toggleClerk(w, tileAt(13, 3)) || operate(w);
  if (why) throw Error(why);
  return w;
}

// A second valley beyond the thirty-cell seam. Public paths circle the range,
// with the kitchen doors and keeper gates facing the inner service lanes.
export function marketPark() {
  let w=expandPark(largePark());
  function put(i:number,j:number,t:Tool) {
    const msg=edit(w,tileAt(i,j),t);
    if(msg)throw Error([i,j,t,msg].join(" "));
  }
  function lot(i:number,j:number,t:Tool,d:number){
    const p=tileAt(i,j), result=planLot(w,p,t,d,t!=="觀景臺");
    if(!result.world)throw Error([i,j,t,result.error].join(" "));
    w=result.world;
    if(t==="禮品店"){
      const error=toggleClerk(w,p);
      if(error)throw Error(error);
    }
  }
  for(let i=28;i<=39;i++)put(i,2,"步道");
  for(let j=3;j<=20;j++)put(39,j,"步道");
  for(let i=38;i>=27;i--)put(i,20,"步道");
  for(let j=15;j<20;j++)put(27,j,"步道");
  for(const j of [5,17])for(let i=28;i<39;i++)put(i,j,"員工道");
  for(let j=6;j<17;j++)put(38,j,"員工道");
  for(let i=29;i<=37;i++)for(let j=7;j<=15;j++)
    if(i===29||i===37||j===7||j===15)put(i,j,i===36&&j===7?"工作門":"圍欄");
  put(36,6,"員工道");
  put(36,8,"食臺");
  for(let i=32;i<=34;i++)for(let j=10;j<=12;j++)put(i,j,"池塘");
  put(30,10,"赤狐");
  lot(28,10,"觀景臺",1);
  lot(30,3,"茶屋",0);
  lot(34,3,"禮品店",0);
  lot(32,19,"驛站",2);
  lot(36,19,"茶屋",2);
  return w;
}
