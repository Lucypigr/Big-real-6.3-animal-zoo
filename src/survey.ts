import {groundAnimal,shadeAt,shadeRelief,sunnyHeat,shadeLayer} from "./shade.ts";
import { tileAt } from "./board.ts";
import {sound,walkers} from "./crowdNoise.ts";
import { contactSources, exposure } from "./vet.ts";
import { protectedContact, sheltered } from "./ward.ts";
import {
  deliveryPath,
  gate,
  N,
  x,
  z,
  publicWay,
  visibleAnimals,
  type World,
} from "./world.ts";
import { network } from "./utilities.ts";
import { assess } from "./welfare.ts";
import { disturbance } from "./journal.ts";
import { skyAt } from "./climate.ts";
import { submerged, extreme } from "./hazards.ts";
import { closedForRepair } from "./personnel.ts";

export const layers = [
  "福利",
  "擁塞",
  "視野",
  "水質",
  "水電",
  "安全",
  "干擾",
  "噪音",
  "氣候",
  shadeLayer,
  "補給",
  "檢疫",
  "清潔",
  "排水",
] as const;
export type Layer = (typeof layers)[number];
export type Reading = {
  p: number;
  level: number;
  detail: string;
  animal?: number;
  emitter?: number;
  destination: string;
};
export function survey(w: World, layer: Layer) {
  const spots = new Map<number, Reading>();
  function add(
    p: number,
    level: number,
    detail: string,
    destination: string,
    animal?: number,
  ) {
    const before = spots.get(p);
    if (!before || before.level < level)
      spots.set(p, { p, level, detail, destination, animal });
  }
  switch (layer) {
    case "清潔": {
      for (const [p,c] of w.land.entries()) if (c.type==="茶屋" || c.type==="禮品店") {
        const d=w.cleaning?.sites[p], n=d?.loose??0;
        add(p,n>=3?3:n?2:(d?.sorted??0)>=4?1:0,c.type+" · "+(!w.cleaning?"尚未啟用計畫":"散落 "+n+" · "+(d?.bin?"桶內 "+d.sorted+"/6":"未設桶")),"環境清潔")
      }
      break;
    }
    case "檢疫": {
      const sources = contactSources(w);
      for (const a of w.animals) {
        const c = w.vet?.cases[a.id],
          from = exposure(w, a, sources);
        const ward = sheltered(w, a.id);
        const status = c
          ? "棲熱" + (c.source ? " · 接觸 #" + c.source : " · 飲食失衡")
          : a.waterInjury
            ? "水質受損 · 待治療" + (from ? " · 鄰近病例 #" + from.id : "")
          : from
            ? "鄰近病例 #" + from.id
            : a.health < 100
              ? "健康受損"
              : "健康穩定";
        const note = ward
          ? w.vet!.ward!.examined.includes(a.id)
            ? " · 休養已診"
            : " · 休養待診"
          : protectedContact(w, a.id) || c?.isolated
            ? " · 已防護"
            : "";
        add(
          a.p,
          c ? 3 : from || a.health < 100 ? 2 : ward ? 1 : 0,
          a.species + " #" + a.id + " · " + status + note,
          "獸醫",
          a.id,
        );
      }
      break;
    }
    case "福利":
      for (const a of w.animals) {
        const r = assess(w, a);
        add(
          a.p,
          r.priority === 2 ? 3 : r.priority,
          a.species + " " + a.id + " · " + (r.issues[0] ?? "需求穩定"),
          "評估",
          a.id,
        );
      }
      break;
    case "噪音": {
      const {people,index,source,hushed,traffic,dominant} = sound(w);
      const label=(p:number)=>(w.quiet?.traffic?"合計 ":"人聲 ")+index[p]+"/100"+(traffic.has(p)?" · "+traffic.get(p)!.name:"");
      const level=(v:number)=>v>=50?3:v>=22?2:v>=14?1:0;
      for (const [p,c] of w.land.entries()) if(publicWay(c.type)) {
        add(p,level(index[p]), c.type+" · "+(people.get(p)??0)+" 人 · "+label(p)+(w.quiet?.zones.includes(p)?" · 已設告示":hushed.has(p)?" · 安靜區":""),"團客");
        spots.get(p)!.emitter=p;
      }
      for(const [p,m] of traffic)if(!publicWay(w.land[p].type))
        add(p,level(index[p]),label(p),m.name);
      for (const a of w.animals) {
        const p=a.p, q=source[p], pressure=a.tension??0;
        add(p,Math.max(level(index[p]),pressure>=60?3:pressure>=25?2:0),a.species+" #"+a.id+" · "+label(p)+(w.quiet?" · 壓力 "+pressure:"")+(q>=0?" · 主聲源 "+coord(q)+" "+(dominant[p]?traffic.get(q)?.name:w.land[q].type):" · 周圍無人"),"評估",a.id);
        if(q>=0&&!dominant[p])spots.get(p)!.emitter=q;
      }
      break;
    }
    case "擁塞": {
      const counts = walkers(w);
      for (const [p, c] of w.land.entries())
        if (publicWay(c.type)) {
          const people = counts.get(p) ?? 0;
          add(
            p,
            people >= 6 ? 3 : people >= 4 ? 2 : people >= 2 ? 1 : 0,
            people + " 位行人 · 排隊 " + c.queue.length + " 人",
            "團客",
          );
        }
      break;
    }
    case "視野":
      for (const [p, c] of w.land.entries())
        if (c.type === "觀景臺") {
          const seen = visibleAnimals(w, p);
          add(
            p,
            seen.length ? 0 : 2,
            seen.length
              ? "可見 " + [...new Set(seen.map((a) => a.species))].join("、")
              : "目前無動物可見，請查看距離及遮擋",
            "客流",
          );
        }
      break;
    case "水質":
      for (const [p, c] of w.land.entries())
        if (c.type === "池塘") {
          const loss = w.utilities?.waterLoss[p] ?? 0;
          add(
            p,
            loss > 50 ? 3 : loss ? 1 : 0,
            w.utilities
              ? "過濾缺損 " +
                  loss +
                  " / 100" +
                  (loss > 50 ? " · 有健康風險" : "")
              : "未啟用水電模擬",
            "水電",
          );
        }
      break;
    case "水電":
      for (const s of network(w)?.sites ?? [])
        for (const p of s.cells)
          add(
            p,
            s.issue ? 3 : 0,
            s.kind +
              " · " +
              (s.issue || "運作中") +
              " · 水 " +
              s.water +
              " / 電 " +
              s.power,
            "水電",
          );
      break;
    case "安全": {
      const watch = w.watch;
      for (const [p, c] of w.land.entries())
        if (c.type === "工作門") {
          const incident = watch?.incident;
          add(
            p,
            incident?.door === p ? 3 : watch && watch.risk > 0 ? 1 : 0,
            incident?.door === p
              ? incident.stage
              : watch
                ? "全園風險 " + watch.risk.toFixed(1)
                : "未啟用保全",
            "安全中心",
          );
        }
      for (const pair of w.mixing?.alerts ?? [])
        for (const a of w.animals)
          if (a.id === pair.hunter || a.id === pair.target)
            add(a.p, 3, a.species + " " + a.id + " · 混養追逐", "混養");
      break;
    }
    case "干擾":
      for (const a of w.animals) {
        const event = disturbance(a, w.time, 80);
        add(
          a.p,
          event ? 2 : 0,
          a.species +
            " " +
            a.id +
            (event
              ? " · " + ((w.time - event.at) / 10).toFixed(1) + " 秒前施工警戒"
              : " · 近 8 秒無施工警戒"),
          "評估",
          a.id,
        );
      }
      break;
    case "排水": {
      for(const [p,c] of w.land.entries()) if(c.type==="步道"){
        const g=w.drainage?.inlets[p],v=w.drainage?.depth[p]??0;
        add(p,submerged(w,p)||g?.used===300?3:v>=6?2:v?1:0,
          !w.drainage?"尚未啟用雨水排水":v+" mm"+(g?" · "+(g.pump?"抽水泵":"截水溝")+" · 淤積 "+g.used+"/300":""),"雨水排水");
      }
      break;
    }
    case shadeLayer: {
      const sky=w.climate && skyAt(w.climate,w.time);
      const hot=sunnyHeat(w,sky,extreme(w)==="熱浪");
      for(const a of w.animals){
        if(!groundAnimal(a))continue;
        const cover=shadeAt(w,a.p);
        const level=hot ? (a.thirst>75?3:cover===0?2:cover<.5?1:0) : 0;
        const effect=hot && w.climate?.shade ? "高溫額外口渴減少 "+Math.round(shadeRelief(cover)*100)+"%" : "遮蔭潛力 "+Math.round(cover*100)+"%";
        add(a.p,level,a.species+" #"+a.id+" · 口渴 "+Math.round(a.thirst)+" · "+effect,
          w.climate?"評估":"氣象",a.id);
      }
      break;
    }
    case "氣候": {
      const sky = w.climate && skyAt(w.climate, w.time);
      const hazard = extreme(w);
      for (const [p, c] of w.land.entries())
        if (submerged(w, p) || publicWay(c.type) || c.type === "池塘")
          add(
            p,
            submerged(w, p) ? 3 : hazard ? 2 : 0,
            submerged(w, p)
              ? "積水 · 通行減速"
              : sky
                ? (hazard ?? sky.weather) +
                  " · 全園 " +
                  sky.temp +
                  "°C 相對濕度 " +
                  sky.rh +
                  "%"
                : "未啟用氣候",
            "氣象",
          );
      break;
    }
    case "補給":
      for (const [p, c] of w.land.entries())
        if (["茶屋", "驛站", "食臺", "禮品店"].includes(c.type)) {
          const fault = closedForRepair(w, p);
          const blocked = !deliveryPath(w, gate, p);
          add(
            p,
            blocked || fault || c.stock === 0
              ? 3
              : c.stock <= 2
                ? 2
                : c.stock <= 5
                  ? 1
                  : 0,
            (blocked ? "通道中斷 · " : "") +
              (fault ? "停業待修 · " : "") +
              "剩餘 " +
              c.stock +
              " 份",
            blocked ? "補給通道檢查" : fault ? "員工管理" : "補給排程",
          );
        }
      break;
  }
  return [...spots.values()].sort((a, b) => b.level - a.level || a.p - b.p);
}
export const coord = (p: number) => x(p) + 1 + "・" + (z(p) + 1);
export const cellAt = (u: number, v: number,N=15) =>
  u >= 0 && v >= 0 && u < 1 && v < 1
    ? tileAt(Math.floor(u*N),Math.floor(v*N))
    : undefined;
