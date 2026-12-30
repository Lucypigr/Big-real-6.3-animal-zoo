import { width as sideOf, shiftTile as moveBy, tileAt } from "./board.ts";
import {door,venue as isLot,planLot} from "./expansion.ts";
import {bushPrice,transplant,validBush,type Bush} from "./shrubs.ts";
import {coat,priceOf,validSurface,type Surface} from "./surface.ts";
import { isWood, type Wood } from "./woodland.ts";
import { crewRoute } from "./staffRoad.ts";
import {
  bill,
  fitHouse,
  isHouse,
  venue,
  rotateHouse,
  type House,
} from "./workshop.ts";
import { network } from "./utilities.ts";
import {
  N,
  edit,
  gate,
  x,
  z,
  publicWay,
  route,
  supplySites,
  deliveryPath,
  toolCost,
  type World,
  type Tool,
} from "./world.ts";

// Layouts contain geometry only. Stocks, residents, reservations and money never travel with them.
const pieces = [
  "草地",
  "池塘",
  "步道",
  "員工道",
  "茶屋",
  "禮品店",
  "驛站",
  "圍欄",
  "觀景臺",
  "工作門",
  "林木",
  "食臺",
] as const;
type Piece = (typeof pieces)[number];
type Plot = { entry?:number; depth?:2; bush?:Bush; surface?: Surface; wood?: Wood; house?: House; col: number; row: number; type: Piece; h: number };
export type Drawing = {
  format: "biosphere.layout";
  version: 1;
  kit: "valley-1";
  name: string;
  author: string;
  width: number;
  height: number;
  plots: Plot[];
};
export const drawingLimit = 32768;
const bounded = (v: number, min: number, max: number) =>
  Number.isSafeInteger(v) && v >= min && v <= max;
const text = (v: string) =>
  typeof v === "string" &&
  v.trim().length > 0 &&
  v.length <= 32 &&
  !/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(v);
function fields(v: object, all: string[]) {
  return (
    v &&
    typeof v === "object" &&
    !Array.isArray(v) &&
    Object.keys(v).length === all.length &&
    all.every((k) => Object.hasOwn(v, k))
  );
}
export function decodeDrawing(raw: string): Drawing {
  if (raw.length > drawingLimit) throw Error("藍圖超過大小上限");
  let d: Drawing;
  try {
    d = JSON.parse(raw);
  } catch {
    throw Error("請使用匯出的 JSON 藍圖");
  }
  if (
    !fields(d, [
      "format",
      "version",
      "kit",
      "name",
      "author",
      "width",
      "height",
      "plots",
    ]) ||
    d.format !== "biosphere.layout" ||
    d.version !== 1 ||
    d.kit !== "valley-1"
  )
    throw Error("不支援的藍圖版本或建材套組，需使用霧溪谷第 1 版");
  if (!text(d.name) || !text(d.author))
    throw Error("名稱及署名需各填 1 至 32 字");
  if (
    !bounded(d.width, 1, N) ||
    !bounded(d.height, 1, N) ||
    !Array.isArray(d.plots) ||
    !bounded(d.plots.length, 1, d.width * d.height)
  )
    throw Error("藍圖為空或尺寸不符");
  const seen = new Set<number>();
  for (const p of d.plots) {
    if (
      !fields(p, [
        ...(p?.entry===undefined?[]:["entry"]),...(p?.depth===undefined?[]:["depth"]),
        "col",
        "row",
        "type",
        "h",
        ...(p?.bush===undefined?[]:["bush"]),
        ...(p?.surface === undefined ? [] : ["surface"]),
        ...(p?.wood === undefined ? [] : ["wood"]),
        ...(p?.house === undefined ? [] : ["house"]),
      ]) ||
      (p.entry!==undefined&&(!bounded(p.entry,0,3)||!isLot(p.type)))||
      (p.depth!==undefined&&(p.depth!==2||p.entry===undefined))||
      !validBush(p.type,p.bush)||
      !validSurface(p.type,p.surface) ||
      (p.wood !== undefined && (p.type !== "林木" || !isWood(p.wood))) ||
      (p.house !== undefined && (!isHouse(p.house) || p.type !== venue(p.house))) ||
      !bounded(p.col, 0, d.width - 1) ||
      !bounded(p.row, 0, d.height - 1) ||
      !bounded(p.h, -3, 3) ||
      !pieces.includes(p.type) ||
      (p.type === "草地" && !p.h && !p.surface && !p.bush)
    )
      throw Error("格位、建材或高度不符");
    const index = p.row * N + p.col;
    if (seen.has(index)) throw Error("重複格位");
    seen.add(index);
  }
  return d;
}
export function trace(
  w: World,
  a: number,
  b: number,
  name: string,
  author: string,
): Drawing {
  if (![a, b].every((i) => bounded(i,0,w.land.length-1)))
    throw Error("選取範圍超出園界");
  const left = Math.min(x(a), x(b)),
    front = Math.min(z(a), z(b));
  const width = Math.abs(x(a) - x(b)) + 1,
    height = Math.abs(z(a) - z(b)) + 1;
  if(width>15||height>15)throw Error("單張藍圖上限 15×15，可跨區取景");
  const plots: Plot[] = [];
  for (let row = 0; row < height; row++)
    for (let col = 0; col < width; col++) {
      const pos=tileAt(left+col,front+row);
      const { type, h, house, wood, surface, bush,front:entrance,rear,wingOf } = w.land[pos];
      if(wingOf!==undefined&&w.shelters?.sites[wingOf]?.lot===pos)throw Error("請將避難用地排除於藍圖範圍");
      if(w.vet?.clinic?.pharmacy?.site===pos)throw Error("請將備藥庫排除於藍圖範圍");
      if(w.boat?.line?.pavilion===pos)throw Error("請將候船廊排除於藍圖範圍");
      if((rear!==undefined&&type==="步道")||(wingOf!==undefined&&w.land[wingOf].type==="步道"))throw Error("候車亭依賴接駁線，請排除站位或先拆亭");
      const other=rear??wingOf;
      if(other!==undefined&&(x(other)<left||z(other)<front||x(other)>=left+width||z(other)>=front+height))throw Error("請框入完整建築和後場");
      const entry=entrance===undefined?undefined:[0,1,2,3].find(i=>door(pos,i)===entrance);
      if(w.vet?.clinic?.site===tileAt(left+col,front+row))throw Error("請將診療站排除在藍圖外，或先還原為一般驛站");
      if(w.amenities?.sites[tileAt(left+col,front+row)])throw Error("請將餐飲與衛生站排除在藍圖外，或先還原為一般驛站");
      if(type==="繫留坪")throw Error("請將繫留坪排除於藍圖範圍，至營運另行選址");
      if (type === "棧橋") throw Error("棧橋依地形施工，請將橋面排除於藍圖範圍");
      if (type === "入口" || (type === "草地" && !h && !surface && !bush)) continue;
      plots.push({ col, row, type, h,...(entry===undefined?{}:{entry}),...(rear===undefined?{}:{depth:2}), ...(bush?{bush}:{}), ...(surface ? { surface } : {}), ...(wood ? { wood } : {}), ...(house ? { house } : {}) });
    }
  if (!plots.length) throw Error("範圍內只有平地或入口，請重新取景");
  return decodeDrawing(
    JSON.stringify({
      format: "biosphere.layout",
      version: 1,
      kit: "valley-1",
      name,
      author,
      width,
      height,
      plots,
    }),
  );
}
export function turn(d: Drawing): Drawing {
  // On screen the entrance row is at the bottom.
  return {
    ...d,
    width: d.height,
    height: d.width,
    plots: d.plots.map((p) => ({
      ...p,
      ...(p.entry===undefined?{}:{entry:(p.entry+1)%4}),
      col: p.row,
      row: d.width - 1 - p.col,
      ...(p.house ? { house: rotateHouse(p.house) } : {}),
    })),
  };
}
export function site(origin: number, col: number, row: number,limit=15) {
  if (
    !bounded(origin,0,limit*limit-1) ||
    x(origin) + col >= limit ||
    z(origin) + row >= limit
  )
    return -1;
  return moveBy(origin,col,row);
}
export function quote(w: World, d: Drawing, origin: number) {
  const plans: { p: number; tools: Tool[] }[] = [];
  let cost = 0;
  if (site(origin,d.width-1,d.height-1,sideOf(w)) < 0)
    return { error: "藍圖超出園界，請重新選點或旋轉" } as const;
  for (const plot of d.plots) {
    const p = site(origin,plot.col,plot.row,sideOf(w)),
      cell = w.land[p];
    if (cell.wingOf!==undefined||cell.type !== "草地")
      return {
        error: location(p) + "已有" + cell.type + "，請移至空地",
      } as const;
    const delta = plot.h - cell.h;
    const tools: Tool[] = Array(Math.abs(delta)).fill(
      delta > 0 ? "升高" : "降低",
    );
    if(plot.entry!==undefined)cost+=toolCost(plot.type);else if (plot.type !== "草地") tools.push(plot.type);
    if (tools.length) plans.push({ p, tools });
    if(plot.bush && plot.bush!==cell.bush)cost+=bushPrice(plot.bush);
    if (plot.surface && plot.surface !== cell.surface) cost += priceOf(plot.surface);
    if (plot.house) cost += bill(plot.house).cost;
    for (const t of tools) cost += toolCost(t);
  }
  if (!cost) return { error: "高度已相同，無須施工" } as const;
  if (cost > w.cash)
    return { error: "資金不足，尚缺 $" + (cost - w.cash) } as const;
  let world = structuredClone(w);
  for (const { p, tools } of plans) {
    for (const t of tools) {
      const error = edit(world, p, t);
      if (error) return { error: location(p) + error } as const;
    }
  }
  for (const plot of d.plots) {
    if(plot.entry!==undefined){
      const p=site(origin,plot.col,plot.row,sideOf(w)),r=door(p,(plot.entry+2)%4);
      if(plot.depth&&(x(r)<x(origin)||z(r)<z(origin)||x(r)>=x(origin)+d.width||z(r)>=z(origin)+d.height))return {error:"後場超出藍圖"} as const;
      const result=planLot(world,p,plot.type,plot.entry,!!plot.depth);
      if(!result.world)return {error:location(p)+result.error} as const;
      world=result.world;
    }
  }
  for(const plot of d.plots){
    if(plot.bush)transplant(world,site(origin,plot.col,plot.row,sideOf(w)),plot.bush);
    if (plot.surface) coat(world,site(origin,plot.col,plot.row,sideOf(w)),plot.surface);
    if (plot.wood) world.land[site(origin,plot.col,plot.row,sideOf(w))].wood = plot.wood;
    if (!plot.house) continue;
    const p = site(origin,plot.col,plot.row,sideOf(w));
    const error = fitHouse(world, p, plot.house);
    if (error) return { error: location(p) + error } as const;
  }
  // Check after all connected pieces are in place. The regular single-tool rules
  // allow temporary islands during manual construction.
  for (const { p } of plans) {
    if (
      world.land[p].type==="員工道" && !crewRoute(world,gate,n=>n===p)
    ) return {error:location(p)+"員工道需接回入口"} as const;
    if (
      publicWay(world.land[p].type) &&
      !route(world, p, false, (q) => q === gate)
    )
      return { error: location(p) + "需以步道連回入口，請檢查高差" } as const;
  }
  // A fence can cut off an existing station outside the selected rectangle.
  // Existing unrelated route problems should not block a repair elsewhere.
  for (const p of supplySites(world)) {
    if (
      !deliveryPath(world, gate, p) &&
      (w.land[p].type === "草地" || deliveryPath(w, gate, p))
    )
      return {
        error:
          location(p) +
          "補給員無法到達" +
          world.land[p].type +
          "旁，請預留工作門",
      } as const;
  }
  // Pipes are local to the destination park. Simulate consumers against the new footprint.
  const issues = network(world)?.sites.filter((s) => s.issue) ?? [];
  const utilityNotice = issues.length
    ? "施工後水電異常 " +
      issues.length +
      " 處 · " +
      issues
        .slice(0, 3)
        .map((s) => location(s.p) + " " + s.kind + " " + s.issue)
        .join("、") +
      "。請查營運的水電管網。"
    : "";
  return { world, cost, utilityNotice } as const;
}
export const location = (p: number) =>
  (x(p)>=26?"A":"")+String.fromCharCode(65 + x(p)%26) + (z(p) + 1);
export function isEdit(t: Tool) {
  return (
    t === "升高" || t === "降低" || t === "拆除" || pieces.some((k) => k === t)
  );
}

// Paused edits can also change keeper orders, paths and disturbance journals.
// Use full states for exact rollback including keys removed by construction.
// A different park or any intervening simulation/management action breaks the chain.
export class BuildHistory {
  private frames: string[] = [];
  private index = -1;
  private owner?: World;
  clear() {
    this.owner = undefined;
    this.frames = [];
    this.index = -1;
  }
  private sync(w: World, raw: string) {
    if (this.owner !== w || this.frames[this.index] !== raw) this.clear();
  }
  available(w: World) {
    this.sync(w, JSON.stringify(w));
    return { undo: this.index > 0, redo: this.index + 1 < this.frames.length };
  }
  record(w: World, before: string, next: World) {
    this.sync(w, before);
    if (this.index < 0) {
      this.frames.push(before);
      this.index = 0;
    }
    this.frames.length = this.index + 1;
    this.frames.push(JSON.stringify(next));
    let bytes = this.frames.reduce((s, frame) => s + frame.length, 0);
    while (
      this.frames.length > 2 &&
      (bytes > 2_000_000 || this.frames.length > 33)
    ) {
      bytes -= this.frames.shift()!.length;
    }
    this.index = this.frames.length - 1;
    this.owner = next;
  }
  step(w: World, op: "undo" | "redo"): World | undefined {
    if (!this.available(w)[op]) return;
    this.index += op === "undo" ? -1 : 1;
    this.owner = JSON.parse(this.frames[this.index]);
    return this.owner;
  }
}
