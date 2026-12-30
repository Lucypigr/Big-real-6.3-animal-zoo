import { installed, logCase } from "./incidents.ts";
import { clearEmergency, warningDepth, wetRoads } from "./drainage.ts";
import { skyAt } from "./climate.ts";
import { allocate } from "./finance.ts";
import { near, x, z, type World } from "./world.ts";
import { invalidateGrid, lifespan } from "./utilities.ts";
import { active } from "./expedition.ts";

const kinds = ["風暴", "熱浪", "寒流"] as const;
type Kind = (typeof kinds)[number];
export type WeatherInjury = {
  kind: "熱浪" | "寒流";
  start: number;
  at: number;
  cell: number;
  need: number;
};
export function validWeatherInjury(w: World, hit: WeatherInjury | undefined, at: number) {
  return hit === undefined || (!!hit &&
    (hit.kind === "熱浪" || hit.kind === "寒流") &&
    Number.isSafeInteger(hit.start) && hit.start >= 100 &&
    Number.isSafeInteger(hit.at) && hit.at >= hit.start && hit.at <= at &&
    hit.at - hit.start < 200 && (hit.at - hit.start) % 20 === 0 &&
    Number.isSafeInteger(hit.cell) && !!w.land[hit.cell] &&
    Number.isFinite(hit.need) && hit.need > 75 && hit.need <= 100);
}
type Incident = {
  kind: Kind;
  start: number;
  practice: boolean;
  protected: boolean;
  cells: number[];
  exposed: number;
  disrupted: boolean;
};
export type Hazards = {
  version: 1;
  enabled: boolean;
  completed: number;
  prevented: number;
  last?: Incident;
  current?: Incident;
};
export function weatherHold(w: World) {
  const i = w.hazards?.current;
  return !!i && i.kind === "風暴" && w.time >= i.start;
}
export function extreme(w: World) {
  const i = w.hazards?.current;
  if (i && w.time >= i.start && !i.protected) return i.kind;
}
export function submerged(w: World, p: number) {
  if (w.drainage) return (w.drainage.depth[p] ?? 0) >= warningDepth;
  return !!w.hazards?.current?.cells.includes(p);
}
function init(w: World) {
  return (w.hazards ??= {
    version: 1,
    enabled: false,
    completed: 0,
    prevented: 0,
  });
}
export function toggleDisasters(w: World) {
  if (!w.climate) return "請先啟用四季循環";
  const h = init(w);
  h.enabled = !h.enabled;
  return h.enabled ? "從下一日開始預警" : "停止新增預警，現有事件仍會結算";
}
function start(kind: Kind, time: number, practice = false): Incident {
  return {
    kind,
    start: time + 100,
    practice,
    protected: false,
    cells: [],
    exposed: 0,
    disrupted: false,
  };
}
export function drill(w: World) {
  const h = init(w);
  if (h.current) return "請等本次警報解除";
  h.current = start("風暴", w.time, true);
  return "10 秒後開始演練，營運與費用照常結算";
}
export function protect(w: World) {
  const i = w.hazards?.current;
  if (!i) return "目前無預警";
  if (i.protected) return "已部署應變設備";
  const fee = w.time < i.start ? 45 : 90;
  if (w.cash < fee) return "資金不足，仍可等候自然恢復";
  w.cash -= fee;
  w.spent += fee;
  allocate(w, "disaster", fee);
  if (i.kind === "風暴" && i.start <= w.time && w.drainage) clearEmergency(w);
  i.protected = true;
  i.cells = [];
  // Equipment damage is independent of pumping and still needs repair.
  return i.kind === "風暴"
    ? "移動泵已部署，風暴期間交通仍停駛"
    : "臨時溫控站已部署";
}
function risk(w: World): Kind | undefined {
  const s = skyAt(w.climate!, w.time);
  if (s.forecast === "暴雨") return "風暴";
  if (s.temp >= 35) return "熱浪";
  if (s.temp <= -10) return "寒流";
}
// Select low paths where runoff has no downhill outlet. Do not invalidate
// walking routes or change land ownership while a visitor is in transit.
function runoff(w: World) {
  if (w.drainage) return wetRoads(w).slice(0,8);
  return w.land
    .flatMap((l, p) =>
      l.type === "步道" && near(p, w).every((n) => w.land[n].h >= l.h) ? [p] : [],
    )
    .sort((a, b) => w.land[a].h - w.land[b].h || a - b)
    .slice(0, 8);
}
export function disasterTick(w: World) {
  const h = w.hazards;
  if (!h) return;
  if (!h.current && h.enabled && w.climate && w.time % 600 === 0) {
    const k = risk(w);
    if (k) h.current = start(k, w.time);
  }
  const i = h.current;
  if (!i) return;
  const dt = w.time - i.start;
  if (dt < 0) return;
  if (dt >= 200) {
    h.completed++;
    if (i.protected && !i.disrupted && !i.exposed) h.prevented++;
    h.last = i;
    logCase(w, "weather");
    delete h.current;
    return;
  }
  if (!dt && i.kind === "風暴")
    w.rainUntil = Math.max(w.rainUntil ?? 0, w.time + 200);
  if (i.protected) return;
  if (i.kind === "風暴") {
    if (dt % 10 === 0) i.cells = runoff(w);
    const u = w.utilities;
    if (dt === 50 && u && u.wear < lifespan) {
      // A maintained grid tolerates the surge. Backup uses the normal charge clock.
      u.wear = Math.min(lifespan, u.wear + (installed(w,"風暴") ? 750 : 3000));
      i.disrupted = u.wear === lifespan;
      invalidateGrid(w);
    }
  }
  if (dt % 20 === 0) {
    for (const g of w.guests) {
      if(g.refuge===g.p&&!g.t&&!w.boat?.line?.riders.includes(g.id)&&!w.balloon?.line?.riders.includes(g.id))continue;
      if (i.kind === "風暴" && !submerged(w, g.p)) continue;
      if (g.visit && !g.visit.discomfort) {
        g.visit.discomfort = true;
        i.exposed++;
      }
    }
    if (i.kind !== "風暴" && !active(w, "福利保護")) {
      for (const a of w.animals) {
        const value = i.kind === "熱浪" ? a.thirst : a.hunger;
        if (a.health > 0 && value > 75 && (!installed(w,i.kind) || dt % 40 === 0)) {
          a.weatherInjury = { kind: i.kind, start: i.start, at: w.time, cell: a.p, need: value };
          a.health = Math.max(0, a.health - 1);
        }
      }
    }
  }
}
export function hazardText(w: World) {
  const h = w.hazards,
    i = h?.current;
  const mode = h?.enabled ? "自動預警開" : "自動預警關";
  if (!i) {
    const r = h?.last;
    return (
      mode +
      " · 次日開始偵測暴雨、35°C 以上或 −10°C 以下。\n" +
      (r
        ? "上次" +
          r.kind +
          (r.practice ? "演練" : "") +
          "已解除 · 不適 " +
          r.exposed +
          " 人" +
          (r.disrupted ? " · 電網曾故障，請查水電管網" : "") +
          " · 累計 " +
          h!.completed +
          " 次，防護成功 " +
          h!.prevented +
          " 次"
        : "演練也會影響交通、評價、電網及收支。")
    );
  }
  const left = i.start - w.time;
  return (
    mode +
    " · " +
    i.kind +
    (i.practice ? "演練" : "") +
    (left > 0
      ? "倒數 " + Math.ceil(left / 10) + " 秒"
      : "中，剩 " + Math.ceil((200 + left) / 10) + " 秒") +
    "\n" +
    (i.kind === "風暴"
      ? "高風停駛 · 低窪步道減速 · 第 5 秒電網磨耗 +" + (installed(w,"風暴") ? 750 : 3000) + "，備援可接手"
      : i.kind === "熱浪"
        ? "口渴加快，超過 75 損害健康"
        : "飢餓加快，超過 75 損害健康") +
    "\n" +
    (i.protected ? "已防護" : left > 0 ? "預防 $45" : "搶險 $90") +
    " · 不適 " +
    i.exposed +
    " 人" +
    (i.disrupted ? " · 電網曾故障，請查水電管網" : "") +
    (i.cells.length
      ? "\n積水 " + i.cells.map((p) => x(p) + 1 + "・" + (z(p) + 1)).join(" / ")
      : "")
  );
}
export function validHazards(w: World) {
  const h = w.hazards;
  if (h === undefined) return true;
  const n = (v: number) => Number.isSafeInteger(v) && v >= 0;
  function ok(i: Incident | undefined, past: boolean) {
    if (i === undefined) return true;
    return (
      !!i &&
      kinds.includes(i.kind) &&
      n(i.start) &&
      i.start >= 100 &&
      (past
        ? i.start + 200 <= w.time
        : i.start + 200 > w.time && i.start <= w.time + 100) &&
      typeof i.practice === "boolean" &&
      typeof i.protected === "boolean" &&
      typeof i.disrupted === "boolean" &&
      n(i.exposed) &&
      Array.isArray(i.cells) &&
      i.cells.length <= 8 &&
      new Set(i.cells).size === i.cells.length &&
      i.cells.every((p) => n(p) && p < w.land.length) &&
      (!i.cells.length ||
        (!i.protected && i.kind === "風暴" && i.start <= w.time)) &&
      (!i.disrupted || (i.kind === "風暴" && i.start + 50 <= w.time))
    );
  }
  return (
    !!h &&
    h.version === 1 &&
    typeof h.enabled === "boolean" &&
    (!h.enabled || !!w.climate) &&
    n(h.completed) &&
    n(h.prevented) &&
    h.prevented <= h.completed &&
    !!h.last === h.completed > 0 &&
    ok(h.current, false) &&
    ok(h.last, true)
  );
}
