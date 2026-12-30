import { width as sideOf } from "./board.ts";
import { extension, extend, type Extension } from "./perimeter.ts";
import { catalog, N, x, z, toolCost, type World } from "./world.ts";
import {
  assess,
  patrol,
  suggest,
  improve,
  address,
  type Proposal,
} from "./welfare.ts";
type Project = Proposal | Extension;
type Animal = World["animals"][number];
type Button = (label: string, click: () => void) => HTMLButtonElement;
export function dashboard(
  w: World,
  p: HTMLElement,
  action: Button,
  open: (id: number) => void,
  refresh: () => void,
) {
  const list = patrol(w);
  p.id = "patrol";
  p.textContent = list.length
    ? "福利巡查 · " +
      list.length +
      " 隻\n需照護 " +
      list.filter((a) => a.priority === 2).length +
      "　留意 " +
      list.filter((a) => a.priority === 1).length +
      "　穩定 " +
      list.filter((a) => !a.priority).length
    : "請先引進動物";
  action("重新巡查", refresh);
  for (const row of list) {
    const b = action(
      "[" +
        ["穩定", "留意", "需照護"][row.priority] +
        "] " +
        row.species +
        " " +
        row.id +
        " · " +
        row.stage +
        "\n" +
        (row.issues[0] ?? "可達食臺 · 尚有 " + row.info.stock + " 份"),
      () => open(row.id),
    );
    b.className = "deck priority-" + row.priority;
    b.dataset.animal = String(row.id);
  }
}
function habitatMap(
  map: HTMLCanvasElement,
  w: World,
  a: Animal,
  report: ReturnType<typeof assess>,
  plan?: Project,
) {
  const N=sideOf(w);const { info, coverage } = report;
  const c = map.getContext("2d")!;
  const reach = new Set(info.reach);
  for (const [i, t] of w.land.entries()) {
    const u = x(i) * 20,
      v = (N - 1 - z(i)) * 20;
    c.fillStyle = info.cells.has(i)
      ? t.type === "池塘"
        ? "#267baa"
        : "#508552"
      : t.type === "圍欄" || t.type === "工作門"
        ? "#806e57"
        : t.type === "池塘"
          ? "#aacbd2"
          : "#e0e1d3";
    if (reach.has(i)) c.fillStyle = "#00877d";
    if (coverage.trays.has(i))
      c.fillStyle = w.land[i].stock ? "#b55c18" : "#8d3534";
    c.fillRect(u, v, 19, 19);
    if (report.boundary.includes(i)) {
      c.fillStyle = "#c93452";
      c.fillRect(u + 3, v + 3, 13, 13);
    }
    if (plan?.kind === "外移圍欄" && plan.wall.includes(i)) {
      c.fillStyle = "#1251ab";
      c.fillRect(u, v, 19, 19);
      c.fillStyle = "white";
      c.fillRect(u + 3, v + 8, 13, 3);
    }
    if (plan?.tile === i) {
      c.fillStyle = "#482843";
      c.fillRect(u, v, 19, 19);
      c.fillStyle = "#fff";
      c.fillRect(u + 2, v + 8, 15, 3);
      c.fillRect(u + 8, v + 2, 3, 15);
    }
  }
  if (!info.reach && report.population >= 3 && coverage.longest && !plan) {
    c.beginPath();
    for (const [j, tile] of coverage.route.entries()) {
      const px = x(tile) * 20 + 10,
        py = (N - 1 - z(tile)) * 20 + 10;
      if (!j) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.lineWidth = 5;
    c.strokeStyle = "#ffe47f";
    c.stroke();
  }
  const u = x(a.p) * 20 + 9.5,
    v = (N - 1 - z(a.p)) * 20 + 9.5;
  c.beginPath();
  c.arc(u, v, 8, 0, Math.PI * 2);
  c.fillStyle = "white";
  c.fill();
  c.lineWidth = 3;
  c.strokeStyle = "#172c2a";
  c.stroke();
}
export function inspection(
  w: World,
  a: Animal,
  p: HTMLElement,
  section: HTMLElement,
  action: Button,
  rebuilt: () => void,
) {
  const grid = document.createElement("div"),
    map = document.createElement("canvas"),
    readings = document.createElement("dl");
  grid.className = "habitat-grid";
  map.width = map.height = sideOf(w) * 20;
  map.setAttribute("role", "img");
  grid.append(map, readings);
  section.append(grid);
  const legend = document.createElement("p"),
    status = document.createElement("p"),
    message = document.createElement("p");
  legend.className = "key";
  status.id = "advice";
  message.setAttribute("role", "status");
  message.hidden = true;
  section.append(legend, status, message);
  let plan: Project | undefined;
  const preview = action("建議選址", () => {
    plan = suggest(w, a);
    message.hidden = false;
    message.textContent = plan
      ? "＋ " + plan.kind + " " + address(plan.tile) + " · 確認後才扣款"
      : "找不到合適空地，請檢查資金、通道及占用。";
    refresh();
  });
  const enlarge = action("擴地選址", () => {
    plan = extension(w, a);
    message.hidden = false;
    message.textContent = plan
      ? "＋ 新草地 " +
        address(plan.tile) +
        " · 外側建三段圍欄，再拆一段。確認後才扣款。"
      : "需有同高直欄及外側三格空地，請檢查資金與補給動線。";
    refresh();
  });
  const confirm = action("確認施工", () => {
    if (!plan) return;
    const result =
      plan.kind === "外移圍欄" ? extend(w, plan) : improve(w, plan);
    message.textContent =
      result ||
      (plan.kind === "外移圍欄" ? "已擴地 1 格" : "已建" + plan.kind) +
        " " +
        address(plan.tile);
    plan = undefined;
    if (!result) rebuilt();
    refresh();
  });
  const cancel = action("取消選址", () => {
    plan = undefined;
    message.hidden = true;
    refresh();
  });
  const detail = document.createElement("p");
  detail.className = "key";
  section.append(detail);
  let previous = "";
  function refresh() {
    const r = assess(w, a);
    const key = JSON.stringify([
      a.p,
      r.stage,
      r.age,
      r.rows,
      r.boundary,
      r.issues,
      r.info.tray,
      r.info.reach,
      r.coverage.route,
      [...r.coverage.trays].map((i) => [i, w.land[i].stock]),
      plan,
    ]);
    if (previous === key) return;
    previous = key;
    p.textContent =
      a.species +
      " " +
      a.id +
      " · " +
      r.stage +
      " · " +
      r.origin +
      "\n" +
      r.age;
    map.setAttribute(
      "aria-label",
      "個體位於 " +
        address(a.p) +
        "，可達 " +
        r.info.space +
        " 格，通往園界 " +
        r.boundary.length +
        " 格",
    );
    habitatMap(map, w, a, r, plan);
    legend.textContent =
      "白點 個體　綠 陸地　深藍 可達水域　橙 食臺　紅 缺料" +
      (r.boundary.length ? "　紅方塊 可直達園界，請檢查邊界" : "") +
      (plan?.kind === "外移圍欄" ? "　藍 新圍欄　＋ 新草地" : "") +
      (r.info.reach ? "　藍綠 此魚可停靠區" : "") +
      (!r.info.reach && r.population >= 3 && r.coverage.longest && !plan
        ? "　黃線 最遠取食路徑"
        : "");
    readings.replaceChildren();
    for (const [label, value, ok] of r.rows) {
      const term = document.createElement("dt"),
        data = document.createElement("dd");
      term.textContent = label;
      data.textContent = value;
      if (!ok) data.className = "shortage";
      readings.append(term, data);
    }
    status.textContent = r.issues.length
      ? r.issues.join("\n")
      : "目前各項需求穩定";
    preview.textContent =
      r.distribute && r.missing === "食臺" ? "分流選址" : "建議選址";
    preview.hidden = !!plan || !r.missing;
    enlarge.hidden =
      !!plan ||
      r.space >= r.reserved ||
      !!r.boundary.length ||
      catalog[a.species].domain === "水生";
    confirm.hidden = cancel.hidden = !plan;
    if (plan)
      confirm.textContent =
        plan.kind === "外移圍欄"
          ? "擴地 1 格 $" + plan.cost
          : "建" + plan.kind + " $" + toolCost(plan.kind);
    detail.textContent =
      r.info.diet +
      "\n空間為可用格數／建議格數，全部成年預留 " +
      r.reserved +
      " 格。時間與門檻為遊戲設定。";
  }
  refresh();
  return refresh;
}
