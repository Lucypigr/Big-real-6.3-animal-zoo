import {shadeLayer,shadeAt,sunnyHeat} from "./shade.ts";
import {skyAt} from "./climate.ts";
import {extreme} from "./hazards.ts";
import { width as sideOf } from "./board.ts";
import { switchStudy, sign, signPrice, suggestion } from "./crowdNoise.ts";
import {x as colOf,z as rowOf, type World, N, publicWay } from "./world.ts";
import {
  survey,
  layers,
  coord,
  cellAt,
  type Layer,
  type Reading,
} from "./survey.ts";
import { connect, pipePlan } from "./utilities.ts";

export function surveyPanel(
  w: World,
  header: HTMLElement,
  action: (name: string, fn: () => void) => HTMLButtonElement,
  go: (tab: string, id?: number) => void,
  locate: (p: number, shade: boolean) => void,
  changed: () => void,
  initial: Layer = "福利",
) {
  const N=sideOf(w);const section = header.parentElement!;
  header.id = "survey";
  const menu = document.createElement("select");
  menu.setAttribute("aria-label", "熱圖圖層");
  for (const name of layers) menu.add(new Option(name, name));
  const map = document.createElement("canvas");
  map.id = "thermal";
  map.width = map.height = N * 32;
  map.role = "img";
  map.setAttribute("aria-label", "園區熱圖，可點選地點或使用下方選單");
  const ctx = map.getContext("2d")!;
  const key = document.createElement("small");
  const normalKey = "● 穩定　1 留意　2 警示　3 優先處理";
  const info = document.createElement("p");
  info.id = "spot";
  const list = document.createElement("select");
  list.setAttribute("aria-label", "定位問題");
  const message = document.createElement("p");
  message.setAttribute("role", "status");
  const group = document.createElement("div");
  group.className = "survey-controls";
  section.append(menu, map, key, group);
  group.append(list, info, message);
  menu.value = initial;
  let layer: Layer = initial,
    selected: number | undefined,
    tracked: number | undefined,
    current: Reading | undefined,
    last = -1,
    report: Reading[] = [];
  const jump = action("前往現場", () => {
    if (current) locate(current.p, layer===shadeLayer);
  });
  const handle = action("處理", () => {});
  let quote = 0;
  const repair = action("接通管線", () => {
    if (!current) return;
    const error = connect(w, current.p, quote);
    if (!error) changed();
    message.textContent = error || "已接通 · 支付 $" + quote;
    refresh(true);
  });
  const help = document.createElement("small");
  const shade = action("啟用林蔭避暑",()=>{
    if(!w.climate)return go("氣象");
    if(w.climate.shade)delete w.climate.shade;
    else w.climate.shade=true;
    changed();
    message.textContent=w.climate.shade?"已啟用，保留飲水優先":"已停用，恢復原巡遊規則";
    refresh(true);
  });
  const study = action("啟用噪音模擬", () => {
    const error = switchStudy(w);
    if (!error) changed();
    message.textContent =
      error || (w.quiet ? "開始記錄人聲壓力" : "已停用並清除壓力");
    refresh(true);
  });
  const vehicles=action("納入交通噪音",()=>{
    if(!w.quiet)return;
    if(w.quiet.traffic) delete w.quiet.traffic;
    else w.quiet.traffic=true;
    changed();
    message.textContent=w.quiet.traffic?"行駛中的車船與纜車驅動站會增加壓力。告示只降低人聲，可調整班距或停駛。":"只計人聲，既有壓力逐步恢復";
    refresh(true);
  });
  let site: number | undefined,
    install = true;
  const quiet = action("設安靜區", () => {
    if (site === undefined) return;
    const error = sign(w, site, install);
    if (!error) changed();
    message.textContent =
      error || (install ? "已設安靜區，壓力將隨人聲降低而恢復" : "已撤下告示");
    refresh(true);
  });
  let suggested: number | undefined;
  const pinpoint = action("查看聲源", () => {
    if (suggested !== undefined) select(suggested);
  });
  const back = action("返回營運", () => go("營運"));
  group.append(shade,help, quiet, pinpoint, study, vehicles, jump, handle, repair, back);
  function select(p: number) {
    selected = p;
    tracked = report.find((r) => r.p === p)?.animal;
    message.textContent = "";
    refresh(true);
  }
  menu.onchange = () => {
    layer = menu.value as Layer;
    selected = tracked = undefined;
    message.textContent = "";
    refresh(true);
  };
  list.onchange = () => {
    if (list.value.startsWith("a")) {
      const id = Number(list.value.slice(1));
      const entry = report.find((r) => r.animal === id);
      if (entry) select(entry.p);
    } else select(+list.value);
  };
  list.onblur = () => refresh(true);
  map.onclick = (event) => {
    const rect = map.getBoundingClientRect();
    const p = cellAt(
      (event.clientX - rect.left) / rect.width,
      (event.clientY - rect.top) / rect.height,N,
    );
    if (p !== undefined && report.some((r) => r.p === p)) select(p);
  };
  function refresh(force = false) {
    if (!force && w.time - last < 10) return;
    last = w.time;
    report = survey(w, layer);
    // A welfare selection follows the individual even if it changes cells.
    current =
      (tracked === undefined
        ? report.find((r) => r.p === selected)
        : report.find((r) => r.animal === tracked)) ?? report[0];
    const alerts = report.filter((r) => r.level > 0).length;
    header.textContent = "園區熱圖　/　" + layer + "　" + alerts + " 處提醒";
    const options = report.map(
      (r) =>
        [
          r.animal === undefined ? String(r.p) : "a" + r.animal,
          coord(r.p) +
            " " +
            (r.animal === undefined
              ? w.land[r.p].type
              : r.detail.split(" · ")[0]) +
            " · " +
            (r.level || "●"),
        ] as const,
    );
    // Preserve keyboard focus while counts change, especially in live traffic.
    if (document.activeElement !== list || force) {
      list.replaceChildren(
        ...options.map(([p, label]) => new Option(label, String(p))),
      );
      if (current)
        list.value =
          current.animal === undefined
            ? String(current.p)
            : "a" + current.animal;
    }
    const trees=layer===shadeLayer;
    key.textContent=trees?"深綠樹蔭 · 淺褐開闊 · 數字為動物警示":normalKey;
    shade.hidden=!trees;
    shade.textContent=!w.climate?"前往氣象啟用四季":w.climate.shade?"停用林蔭避暑":"啟用林蔭避暑";
    const readings = new Map(report.map((r) => [r.p, r]));
    ctx.fillStyle = "#183e35";
    ctx.fillRect(0, 0, map.width, map.height);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 21px sans-serif";
    for (const [p, c] of w.land.entries()) {
      const x = colOf(p) * 32,
        y = rowOf(p) * 32,
        r = readings.get(p);
      ctx.fillStyle = r
        ? ["#6abab1", "#ecd477", "#ea914e", "#b83829"][r.level]
        : publicWay(c.type)
          ? "#a49c82"
          : c.type === "池塘"
            ? "#396784"
            : c.type === "圍欄"
              ? "#28352d"
              : "#365b48";
      if(trees&&!r&&c.type==="草地"&&c.wingOf===undefined){
        const coverage=shadeAt(w,p);
        ctx.fillStyle=coverage>=.5?"#236447":coverage>0?"#79a968":"#d6be93";
      }
      ctx.fillRect(x + 1, y + 1, 30, 30);
      if (r) {
        ctx.fillStyle = r.level === 3 ? "#fff" : "#16332c";
        ctx.fillText(r.level ? String(r.level) : "•", x + 16, y + 17);
      }
      if (current?.p === p) {
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 4;
        ctx.strokeRect(x + 2, y + 2, 28, 28);
      }
    }
    list.hidden = jump.hidden = !current;
    const destination =
      current?.destination ??
      (layer === "水電"
        ? "水電"
        : layer === "福利"
          ? "照護"
          : layer === "安全"
            ? "安全中心"
            : "建造");
    handle.textContent =
      destination === "評估"
        ? "檢查個體"
        : destination === "水電"
          ? "水電管網"
          : destination === "補給排程" && !w.staff
            ? "前往聘用"
            : "前往" + destination;
    handle.onclick = () =>
      go(
        destination === "補給排程" && !w.staff ? "營運" : destination,
        current?.animal,
      );
    study.hidden = layer !== "噪音";
    help.hidden = study.hidden && !trees;
    vehicles.hidden=layer!=="噪音"||!w.quiet;
    vehicles.textContent=w.quiet?.traffic?"只計人聲":"納入交通噪音";
    study.textContent = w.quiet ? "停用並清除壓力" : "啟用噪音模擬";
    help.textContent = w.quiet
      ? "音量指數達 22 會累積壓力，壓力達 25 時巡遊會避開聲源。告示讓本格和上下左右的人聲減少 75%。"
      : "目前僅預覽。啟用後動物會避開持續的喧鬧聲。";
    if(trees){
      const sky=w.climate&&skyAt(w.climate,w.time);
      const active=sunnyHeat(w,sky,extreme(w)==="熱浪");
      help.textContent=(sky?sky.temp+"°C · "+sky.light+" · "+(active?"高溫":"目前無日曬加成"):"未啟用四季")+
        "。啟用後，炎熱無雨的白天陸生動物巡遊偏好樹蔭，高溫額外口渴最多減半。建造 → 地景 → 林木，可在相鄰空地植樹。";
    }
    const hot = layer === "噪音" ? suggestion(w) : undefined;
    suggested = hot?.[0];
    pinpoint.hidden = !hot;
    if (hot)
      pinpoint.textContent =
        "定位未涵蓋聲源 " + coord(hot[0]) + " · 近 60 秒有 " + hot[1] + " 秒";
    site = current?.emitter;
    quiet.hidden = layer !== "噪音" || !w.quiet || site === undefined;
    if (site !== undefined) {
      install = !w.quiet?.zones.includes(site);
      quiet.textContent =
        (install ? "設安靜區 $" + signPrice : "撤下告示") + " · " + coord(site);
    }
    const plan =
      layer === "水電" && current ? pipePlan(w, current.p) : undefined;
    repair.hidden = !plan;
    if (plan) {
      quote = plan.cost;
      repair.textContent = "接通管線 $" + quote;
    }
    info.textContent = current
      ? current.detail
      : layer === "水電"
        ? "先在水電管網啟用供應。"
        : "此圖層暫無可查看地點。";
  }
  refresh(true);
  return () => refresh();
}
