import { shiftTile as moveBy } from "./board.ts";
import {lockedStore} from "./relay.ts";
import { allocate } from "./finance.ts";
import { construction } from "./journal.ts";
import { safetyLock } from "./safety.ts";
import { network } from "./utilities.ts";
import {
  deliveryPath,
  edit,
  gate,
  near,
  N,
  publicWay,
  receivingEdges,
  keeperWay,
  route,
  supplySites,
  type World,
} from "./world.ts";

// Each slot has a stable part code. Imports contain geometry only, never a
// quote, operator, queue, ledger or inventory. Costs come from this park.
const wall = { 敞開: 0, 木牆: 14, 花格: 19, 玻璃窗: 24 };
export const parts = {
  左牆: wall,
  後牆: wall,
  右牆: wall,
  柱組: { 方杉: 18, 圓木: 22, 束柱: 28 },
  屋面: { 雙坡: 38, 平頂: 24, 拱棚: 45 },
  地面: { 木板: 18, 石磚: 24 },
  門廊: { 通廊: 0, 側推門: 18, 拱門: 26 },
  招牌: { 無: 0, 茶牌: 12, 禮牌: 12, 站牌: 12, 吊燈: 19 },
  家具: {
    無: 0,
    茶架: 20,
    茶櫃: 28,
    風景架: 20,
    典藏櫃: 34,
    靠背椅: 16,
    雙扶手椅: 25,
  },
  飾面: { 原木: 8, 赤陶: 13, 青瓷: 16, 黛藍: 18 },
};
export type Slot = keyof typeof parts;
export const sockets = Object.keys(parts) as Slot[];
export type Venue = "茶屋" | "禮品店" | "驛站";
export type House = {
  version: 1;
  turn: number;
  kind?: Exclude<Venue, "茶屋">;
} & {
  [K in Slot]: keyof (typeof parts)[K];
};
export const sample: House = {
  version: 1,
  turn: 0,
  左牆: "花格",
  後牆: "木牆",
  右牆: "玻璃窗",
  柱組: "方杉",
  屋面: "雙坡",
  地面: "木板",
  門廊: "通廊",
  招牌: "茶牌",
  家具: "茶架",
  飾面: "青瓷",
};
// Unmarked v1 designs keep the original tea room protocol.
export const venue = (h: House): Venue => h.kind ?? "茶屋";
export function template(kind: Venue): House {
  if (kind === "茶屋") return sample;
  if (kind === "禮品店")
    return {
      ...sample,
      kind,
      屋面: "拱棚",
      招牌: "禮牌",
      家具: "典藏櫃",
      飾面: "赤陶",
      柱組: "圓木",
    };
  return {
    ...sample,
    kind,
    地面: "石磚",
    屋面: "平頂",
    招牌: "站牌",
    家具: "靠背椅",
    飾面: "黛藍",
    右牆: "敞開",
  };
}
export function fits(h: House, s: Slot, part: string) {
  if (s === "招牌")
    return part === "無" || part === "吊燈" || part === template(venue(h)).招牌;
  if (s === "家具")
    return (
      part === "無" ||
      {
        茶屋: ["茶架", "茶櫃"],
        禮品店: ["風景架", "典藏櫃"],
        驛站: ["靠背椅", "雙扶手椅"],
      }[venue(h)].includes(part)
    );
  return true;
}
const price = (s: Slot, h: House) => (parts[s] as Record<string, number>)[h[s]];
export function isHouse(h: House) {
  return (
    !!h &&
    typeof h === "object" &&
    !Array.isArray(h) &&
    (!Object.hasOwn(h, "kind") || h.kind === "禮品店" || h.kind === "驛站") &&
    Object.keys(h).length === sockets.length + (h.kind ? 3 : 2) &&
    h.version === 1 &&
    [0, 1, 2, 3].includes(h.turn) &&
    sockets.every(
      (s) =>
        typeof h[s] === "string" &&
        Object.hasOwn(parts[s], h[s]) &&
        fits(h, s, h[s]),
    )
  );
}
export function decodeHouse(raw: string): House {
  if (raw.length > 2048) throw Error("設計碼超過 2048 字");
  let h;
  try {
    h = JSON.parse(raw);
  } catch {
    throw Error("請貼上完整的建築設計碼");
  }
  if (!isHouse(h)) throw Error("建築設計碼無效，請確認部件及版本");
  return h;
}
export const rotateHouse = (h: House): House => ({
  ...h,
  turn: (h.turn + 1) % 4,
});
export function bill(h?: House, old?: House) {
  let cost = h && old && h.turn !== old.turn ? 8 : 0,
    refund = 0;
  for (const s of sockets)
    if (h?.[s] !== old?.[s]) {
      if (h) cost += price(s, h);
      if (old) refund += Math.floor(price(s, old) / 2);
    }
  return { cost, refund };
}
export function salvage(w: World, amount: number) {
  if (!amount) return;
  w.cash += amount;
  w.salvage = (w.salvage ?? 0) + amount;
}
// In local space the serving bench occupies +Z. The two side openings
// and the front stay passable. No road may lead into the back counter.
export function rear(p: number, turn: number) {
  return moveBy(p,[0,1,0,-1][turn],[1,0,-1,0][turn]);
}
function clearBack(w: World, p: number, h: House) {
  const n = rear(p, h.turn);
  return !near(p, w).includes(n) || !publicWay(w.land[n].type);
}
export function cutsCounter(w: World, p: number) {
  return near(p, w).some((n) => {
    const h = w.land[n].house;
    return h && rear(n, h.turn) === p;
  });
}
export function align(w: World, p: number, initial: House) {
  for (let i = 0; i < 4; i++) {
    const h = { ...initial, turn: (initial.turn + i) % 4 };
    const n = rear(p, (h.turn + 2) % 4);
    if (near(p, w).includes(n) && publicWay(w.land[n].type) && clearBack(w, p, h))
      return h;
  }
  for (let i = 0; i < 4; i++) {
    const h = { ...initial, turn: (initial.turn + i) % 4 };
    if (clearBack(w, p, h)) return h;
  }
  return initial;
}
export function validWorkshop(w: World) {
  if (
    w.salvage !== undefined &&
    (!Number.isSafeInteger(w.salvage) ||
      w.salvage <= 0 ||
      2 * w.salvage > w.spent)
  )
    return false;
  let assets = 2 * (w.salvage ?? 0);
  for (const [p, c] of w.land.entries()) {
    if (c.house === undefined) continue;
    if (
      !isHouse(c.house) ||
      c.type !== venue(c.house) ||
      !clearBack(w, p, c.house) ||
      !route(w, gate, false, (d) => d === p)
    )
      return false;
    assets += bill(c.house).cost;
  }
  return assets <= w.spent;
}
// Called only on a transaction copy, also used by a multi-cell blueprint
// after its roads have been laid.
export function fitHouse(w: World, p: number, h: House) {
  if (lockedStore(w,p)) return "站間調撥中，請先完成或退貨";
  const cell = w.land[p];
  if(w.amenities?.sites[p])return "請先於餐飲與衛生站還原驛站";
  if (w.inns?.sites[p]) return "請先於林間旅宿還原驛站";
  if (!isHouse(h) || cell?.type !== venue(h)) return "需要同類建築的有效部件";
  if(cell.front!==undefined&&rear(p,(h.turn+2)%4)!==cell.front)return "模組正門須朝向原入口";
  if (!clearBack(w, p, h)) return "櫃台背面擋住道路，請旋轉或移位";
  if (!route(w, gate, false, (n) => n === p))
    return "請在入口連通的步道旁放置，檢查高差";
  const ends = receivingEdges(w, p, h);
  if (
    !route(
      w,
      gate,
      true,
      (n) => ends.includes(n),
      (t) => keeperWay(w, t),
    )
  )
    return "請在店旁保留補給員可到達的卸貨點";
  const { cost, refund } = bill(h, cell.house);
  if (!cost && !refund) return "配置未改變";
  if (cost > w.cash + refund)
    return "資金不足，尚缺 $" + (cost - w.cash - refund);
  construction(w, p);
  cell.house = { ...h };
  salvage(w, refund);
  w.cash -= cost;
  w.spent += cost;
  allocate(w, "construction", cost, p);
  return "";
}
export function planHouse(w: World, p: number, h: House, remove = false) {
  const c = w.land[p];
  if (!c || !isHouse(h)) return { error: "請選擇合法圖樣與園地" } as const;
  const fresh = c.type === "草地";
  if (remove && !c.house) return { error: "請選擇模組建築" } as const;
  if (!fresh && c.type !== venue(h))
    return { error: "請選空地或既有" + venue(h) } as const;
  if (c.gift?.open) return { error: "請先於禮品店營運暫停營業" } as const;
  if (
    !fresh &&
    (c.queue.length ||
      c.service ||
      w.guests.some((g) => g.goal === p || g.p === p || g.path.includes(p)) ||
      [w.keeper, w.cleaning?.staff, w.personnel?.staff, w.personnel?.partner?.staff, w.docent?.staff].some(
        (k) => k && (k.p === p || k.job === p || k.path.includes(p)),
      ) ||
      (w.watch && safetyLock(w, p)))
  )
    return { error: "顧客或員工使用中，請待離開後再施工" } as const;
  const world = structuredClone(w);
  if (remove || fresh) {
    if(fresh){
      const entrance=rear(p,(h.turn+2)%4);
      if(["入口","步道"].includes(w.land[entrance]?.type))world.land[p].front=entrance;
      else if(w.land.length>225)return {error:"請將正門轉向步道"} as const;
    }
    const error = edit(world, p, remove ? "拆除" : venue(h));
    if (error) return { error } as const;
  }
  if (!remove) {
    const error = fitHouse(world, p, h);
    if (error) return { error } as const;
  }
  for (const n of supplySites(world))
    if (!deliveryPath(world, gate, n) && deliveryPath(w, gate, n))
      return { error: "施工會阻斷其他設施的補給路線" } as const;
  return {
    world,
    cost: world.spent - w.spent,
    refund: (world.salvage ?? 0) - (w.salvage ?? 0),
    issue: network(world)?.byCell.get(p)?.issue ?? "",
  } as const;
}
