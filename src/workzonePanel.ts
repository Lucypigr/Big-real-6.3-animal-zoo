import { width as sideOf } from "./board.ts";
import { N, gate, x, z, type World } from "./world.ts";
import {
  crews as allCrews,
  type Crew,
  type Area,
  assigned,
  assign,
  hired,
  rectangle,
  regions,
  within,
  targets,
} from "./workzones.ts";
const point = (p: number) => "(" + (x(p) + 1) + "," + (z(p) + 1) + ")";
type Action = (name: string, fn: () => void, on?: boolean) => HTMLButtonElement;
export function workzonePanel(
  w: World,
  p: HTMLElement,
  action: Action,
  back: () => void,
  initial?: Crew,
) {
  const N=sideOf(w);const root = p.parentElement!;
  const crews = allCrews.filter((c) => c !== "維護乙" || w.personnel?.partner);
  let r: Crew = initial ?? crews.find((c) => hired(w, c)) ?? crews[0],
    areas = regions(w, r),
    first: number | undefined,
    info = "",
    dirty = false,
    since = -1;
  let deck = !!w.keeper?.cart;
  const roles = crews.map((role) =>
    action(role === "維護員" && w.personnel?.partner ? "維護甲" : role, () => {
      if (r === role) return;
      if (dirty && !confirm("捨棄未套用的分區？")) return;
      r = role;
      areas = regions(w, r);
      first = undefined;
      dirty = false;
      info = "";
      update();
    }),
  );
  const grid = document.createElement("div");grid.style.gridTemplate="repeat("+N+",1fr) / repeat("+N+",1fr)";grid.style.setProperty("--zoom",N*45-1+"px");
  grid.id = "workzone-grid";
  grid.setAttribute("role", "group");
  grid.setAttribute("aria-label", "工作區地圖，選兩個對角");
  const scroll=document.createElement("div");
  scroll.id="zone-window";
  scroll.append(grid);
  const zoom=action("放大格位",()=>{
    const enlarged=grid.classList.toggle("enlarged");
    zoom.textContent=enlarged?"顯示全圖":"放大格位";
    zoom.setAttribute("aria-pressed",String(enlarged));
    if(enlarged) {
      const focus=first??active[0]?.p??112;
      scroll.scrollLeft=cells[focus].offsetLeft-scroll.clientWidth/2+22;
      scroll.scrollTop=cells[focus].offsetTop-scroll.clientHeight/2+22;
    }
  });
  root.append(scroll);
  const cells = w.land.map((c, i) => {
    const el = document.createElement("button");
    el.dataset.area = String(i);
    el.setAttribute("aria-label", c.type + point(i));
    el.style.gridColumn = String(x(i) + 1);
    el.style.gridRow = String(N - z(i));
    el.onclick = () => {
      info = "";
      if (first === undefined) {
        if (areas.length >= 4) info = "最多四區，請先刪除末區";
        else first = i;
      } else {
        const next = rectangle(first, i);
        if (areas.some((a) => a[0] === next[0] && a[1] === next[1]))
          info = "已選過此區";
        else {
          areas.push(next);
          dirty = true;
        }
        first = undefined;
      }
      update();
    };
    grid.append(el);
    return el;
  });
  const rows = document.createElement("div");
  rows.id = "workzone-info";
  root.append(rows);
  const uncovered = new Set<number>();
  const addMissed = action("加入未分派站", () => {
    const eligible = active.filter((t) => t.reachable && uncovered.has(t.p));
    if (areas.length + eligible.length > 4) info = "超過四區，請改畫較大的矩形";
    else if (!eligible.length) info = "未分派站尚無通路";
    else {
      areas.push(...eligible.map((t) => rectangle(t.p, t.p)));
      dirty = true;
      info = "已加入 " + eligible.length + " 站，請套用分區";
    }
    update();
  });
  const undo = action("撤回末區", () => {
    if (first !== undefined) first = undefined;
    else {
      areas.pop();
      dirty = true;
    }
    info = "";
    update();
  });
  action("改為全園", () => {
    areas = [];
    first = undefined;
    dirty = true;
    info = "";
    update();
  });
  const save = action("套用分區", () => {
    if(r==="獸醫")update();
    const skipped = active.filter(({ p }) => !within(areas, p)).length;
    if (
      skipped &&
      skipped !== active.length &&
      !confirm(
        r==="獸醫" ? "區外 "+skipped+" 隻將暫停一般派診，已出診與逾期跨區支援不變。確認？" :
        r + "將略過區外 " + skipped + " 站，已接單與手動派工不受限。確認？",
      )
    )
      return;
    const error = assign(w, r, areas);
    if (!error) dirty = false;
    info =
      error || r + "已套用" + (areas.length ? areas.length + " 區" : "全園");
    update();
  });
  action("返回值勤", () => {
    if (!dirty || confirm("捨棄未套用的分區？")) back();
  });
  const hint = document.createElement("small");
  hint.textContent =
    "點兩個對角新增矩形，同格連點只選一格。每人最多四區，可重疊。綠色為預覽，灰色區外，× 為路斷。只限制自動派工，手動急件與在途工作照常。";
  root.append(hint);
  const list = crews.map((role) => role==="獸醫"?[]:targets(w, role));
  let positions="";
  let active = list[0];
  function update() {
    since = w.time;
    const index = crews.indexOf(r);
    if (deck !== !!w.keeper?.cart) {
      deck = !!w.keeper?.cart;
      list[0] = targets(w, "補給員");
    }
    if(r==="獸醫"){
      const stamp=w.animals.map(a=>a.id+"@"+a.p).join();
      if(stamp!==positions){
        list[index]=targets(w,r);
        positions=stamp;
      }
    }
    hint.textContent="點兩個對角，最多四區。可放大後滑動選格。綠底為預覽，× 表示通路受阻。"+
      (r==="獸醫"?"數字是動物編號，橘線標出受傷、預約或到期個體。依即時位置派診，在途照常。":"手動急件與在途工作照常。");
    active = list[index];
    const selected = active.filter((t) => within(areas, t.p));
    const reachable = selected.filter((t) => t.reachable).length;
    const live = active.filter((t) => assigned(w, r, t.p)).length;
    const patients=new Map(r==="獸醫"?w.animals.map(a=>[a.p,a]):[]);
    const urgent = (i: number) =>
      r==="獸醫" ? w.animals.some(a=>a.p===i&&(a.health<100||w.vet?.orders.includes(a.id)||(w.vet?.rounds?.[a.id]?.due??Infinity)<=w.time)) :
      r === "補給員"
        ? w.land[i].stock <= 2
        : r === "維護員" || r === "維護乙"
          ? (w.personnel?.wear[i] ?? 0) >= 8
          : !!w.cleaning?.sites[i]?.loose ||
            (w.cleaning?.sites[i]?.sorted ?? 0) >= 4;
    const waiting = active.filter(
      (t) => !within(areas, t.p) && urgent(t.p),
    ).length;
    for (const [i, b] of roles.entries()) {
      b.classList.toggle("on", index === i);
      b.setAttribute("aria-pressed", String(index === i));
    }
    p.textContent =
      "分區派工　" +
      (r === "維護員" && w.personnel?.partner ? "維護甲" : r) +
      (r === "維護乙" && !w.personnel?.partnerZone ? " · 跟隨甲" : "") +
      (hired(w, r) ? "" : " · 未到職") +
      "\n" +
      (info ||
        (first !== undefined
          ? "起點 " + point(first) + " · 請點對角"
          : dirty
            ? "預覽尚未套用"
            : "目前 " + live + "/" + active.length + (r==="獸醫"?" 隻":" 站")));
    undo.disabled = first === undefined && !areas.length;
    save.disabled = !hired(w, r) || first !== undefined;
    rows.textContent =
      (areas.length
        ? areas
            .map(([a, b]) => (a === b ? point(a) : point(a) + "–" + point(b)))
            .join("、")
        : "全園") +
      "\n選取 " +
      selected.length +
      "/" +
      active.length +
      " · 可達 " +
      reachable +
      " · 區外急件 " +
      waiting;
    uncovered.clear();
    if (w.personnel?.partner && (r === "維護員" || r === "維護乙")) {
      const linked = r === "維護員" && !w.personnel.partnerZone;
      const other = r === "維護員" ? "維護乙" : "維護員";
      const covered = (p: number) =>
        linked ? within(areas, p) : assigned(w, other, p);
      const overlapping = selected.filter((t) => covered(t.p)).length;
      for (const { p } of active)
        if (!within(areas, p) && !covered(p)) uncovered.add(p);
      rows.textContent +=
        "\n預覽 · 重疊 " +
        overlapping +
        " 站 · 無人負責 " +
        uncovered.size +
        " 站" +
        (uncovered.size ? "（紅底）" : "");
    }
    addMissed.hidden = !uncovered.size;
    addMissed.disabled = first !== undefined;
    const worker =
      r==="獸醫" ? w.vet?.staff : r === "補給員"
        ? w.keeper
        : r === "清潔員"
          ? w.cleaning?.staff
          : r === "維護乙"
            ? w.personnel?.partner?.staff
            : w.personnel?.staff;
    for (const [i, c] of cells.entries()) {
      const t = w.land[i].type,
        site = active.find((q) => q.p === i),
        inside = within(areas, i);
      const icon =
        i === first
          ? "＋"
          : site
            ? site.reachable
              ? r==="獸醫" ? String(patients.get(i)?.id??"") : t.slice(0, 1)
              : "×"
            : i === gate
              ? "入"
              : t === "觀景臺"
                ? "觀"
                : "";
      if (c.textContent !== icon) c.textContent = icon;
      const cls =
        (t === "池塘"
          ? "water"
          : t === "步道" || t === "員工道"
            ? "road"
            : t === "圍欄"
              ? "wall"
              : "grass") +
        (inside ? " inside" : "") +
        (site ? " site" : "") +
        (uncovered.has(i) ? " uncovered" : "") +
        (site && urgent(i) ? " urgent" : "") +
        (i === first ? " origin" : "") +
        (worker?.p === i ? " here" : "");
      if (c.className !== cls || patients.has(i)) {
        c.className = cls;
        c.setAttribute(
          "aria-label",
          t + point(i) + (patients.has(i)?" "+patients.get(i)!.species+" #"+patients.get(i)!.id:"") + (uncovered.has(i) ? " 未分派" : ""),
        );
      }
    }
  }
  update();
  return () => {
    if (w.time < since || w.time-since>=5) update();
  };
}
