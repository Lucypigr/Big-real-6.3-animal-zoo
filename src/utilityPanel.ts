import { width as sideOf } from "./board.ts";
import {x as colOf,z as rowOf, N, x, z, publicWay, type World } from "./world.ts";
import {
  breaker,
  chargeCost,
  connect,
  dismantle,
  lifespan,
  maintenance,
  network,
  packs,
  pipePlan,
  recharge,
  upgrade,
  type Consumer,
} from "./utilities.ts";

type Action = (
  label: string,
  run: () => void,
  active?: boolean,
) => HTMLButtonElement;
const coord = (p: number) => "(" + (x(p) + 1) + ", " + (z(p) + 1) + ")";
const sec = (ticks: number) => Math.ceil(ticks / 10) + " 秒";
export function utilityStatus(w: World) {
  const u = w.utilities;
  if (!u) return "";
  const off = network(w)!.sites.filter((s) => s.issue).length;
  return off
    ? "\n水電異常 " + off + " 處 · 請查管網"
    : u.wear >= lifespan - 600
      ? "\n機組需保養"
      : u.shut
        ? "\n備援供應中"
        : "";
}
// The map and site actions consume the same derived topology as the simulation.
export function utilityPanel(
  w: World,
  p: HTMLElement,
  action: Action,
  back: () => void,
) {
  const section = p.parentElement!;
  p.id = "pipeWorks";
  const text = (el: HTMLElement, value: string) => {
    if (el.textContent !== value) el.textContent = value;
  };
  let refresh = () => {};
  const reset = () => {
    section.replaceChildren(p);
    section.scrollTop = 0;
    refresh = () => {};
  };
  const paragraph = (value: string) => {
    const row = document.createElement("p");
    row.textContent = value;
    section.append(row);
    return row;
  };
  function planMap(route: number[] = []) {
    const grid = network(w)!;
    const path = new Set(route);
    const map = document.createElement("div");
    map.ariaLabel = "管網覆蓋圖，首列上方為入口，位置同下方座標";
    map.role = "img";
    map.style.cssText =
      "display:grid;max-width:248px;aspect-ratio:1;margin:8px auto;background:#eceddc;gap:1px;grid-template-columns:repeat(" +
      sideOf(w) +
      ",1fr);font-size:10px;text-align:center;";
    const lines = new Set(w.utilities!.lines);
    for (const [i, t] of w.land.entries()) {
      const cell = document.createElement("span");
      const site = grid.byCell.get(i);
      const live = grid.connected.has(i);
      const symbol = path.has(i)
        ? "＋"
        : site
          ? site.issue
            ? "!"
            : "●"
          : t.type === "入口"
            ? "入"
            : lines.has(i)
              ? "◆"
              : publicWay(t.type)
                ? "·"
                : "";
      cell.style.cssText =
        "display:grid;place-items:center;line-height:1;color:white;background:" +
        (path.has(i)
          ? "#2754a8"
          : site
            ? site.issue
              ? "#ab4927"
              : "#215f51"
            : live
              ? "#548275"
              : symbol
                ? "#76604a"
                : "#d3d7bf");
      cell.textContent = symbol;
      cell.style.gridColumn=String(colOf(i)+1);cell.style.gridRow=String(rowOf(i)+1);map.append(cell);
    }
    section.append(map);
    paragraph(
      "● 供應　! 異常　◆ 支線　· 步道" + (path.size ? "　＋ 擬建" : ""),
    );
  }
  function run(operation: () => string, success: string) {
    home(operation() || success);
  }
  function quote(site: Consumer) {
    const q = pipePlan(w, site.p);
    reset();
    p.textContent =
      site.kind +
      " " +
      coord(site.p) +
      "\n" +
      (q
        ? "新埋 " + q.path.length + " 格管線，共 $" + q.cost
        : "無可行路徑。請先整平地形，相鄰高差不可超過一級。");
    if (q)
      action("確認埋管 $" + q.cost, () =>
        run(() => connect(w, site.p, q.cost), "已接通支線"),
      );
    action("返回管網", () => home());
    planMap(q?.path);
  }
  function confirm(
    label: string,
    description: string,
    operation: () => string,
  ) {
    reset();
    p.textContent = description;
    action("確認" + label, () => run(operation, "已" + label));
    action("取消", () => home());
  }
  function home(message = "") {
    reset();
    const u = w.utilities;
    const prefix = message ? message + "\n" : "";
    if (!u) {
      p.textContent =
        prefix +
        "公用事業合約 · 本園選配\n入口水電站 $120，額度水 6、電 8。步道自帶管線，偏遠池塘需自費埋管。\n啟用後永久按實際用量收費，水電每單位每 10 秒各 $1。斷供會中止茶飲及研究，池水惡化會傷害動物。";
      action("簽約啟用 $120", () => run(() => upgrade(w, 0), "水電站已啟用"));
      action("返回營運", back);
      return;
    }
    const next = packs[u.tier + 1];
    action("覆蓋圖", () => {
      reset();
      p.textContent = "管網覆蓋 · 從入口沿步道及地下支線供應";
      action("返回管網", () => home());
      planMap();
      for (const i of u.lines)
        action("拆管 " + coord(i), () =>
          confirm(
            "拆管",
            "移除 " + coord(i) + " 地下管線，可能使下游中斷。拆管不退款。",
            () => dismantle(w, i),
          ),
        );
    });
    action("返回營運", back);
    const status = paragraph("");
    const list = document.createElement("div");
    section.append(list);
    if (next)
      action("擴容 $" + next.cost, () =>
        confirm(
          "擴容",
          "水量 " +
            next.water +
            " · 電量 " +
            next.power +
            "\n花費 $" +
            next.cost +
            "。仍須接通支線，僅依實際負載收費。",
          () => upgrade(w, u.tier + 1),
        ),
      );
    const backup = action("購備援 $" + chargeCost, () =>
      run(() => recharge(w), "已備妥 30 秒蓄電與儲水"),
    );
    action(u.shut ? "恢復供應" : "停機檢修", () => {
      if (u.shut) run(() => breaker(w), "已合閘");
      else
        confirm(
          "停機",
          "暫停主機。若沒有備援，研究、解說、茶飲與過濾將中斷。可由此重新開機。",
          () => breaker(w),
        );
    });
    const repair = action("", () =>
      run(() => maintenance(w), "水電機組已復原"),
    );
    paragraph(
      "優先順序為研究站、同高連通池、茶屋、禮品店、驛站。地圖原生水體在引進動物、鄰接食臺或併入人工池後納管。連續使用 20 分鐘須維修，備援只在主機停機時消耗。每 10 秒斷供水質減 5，復供回升 10，水質低於 50 時池內動物會受損。",
    );
    let lastGrid: ReturnType<typeof network>;
    let buttons: HTMLElement[] = [];
    refresh = () => {
      const grid = network(w)!;
      const pack = packs[u.tier];
      const offline = grid.sites.filter((site) => site.issue).length;
      text(
        p,
        prefix +
          "水電管網 · " +
          (offline ? "異常 " + offline + " 處" : "正常") +
          "\n需求／容量　水 " +
          grid.demandWater +
          "/" +
          pack.water +
          " · 電 " +
          grid.demandPower +
          "/" +
          pack.power +
          "\n用量 水 " +
          grid.water +
          " · 電 " +
          grid.power +
          "（單位 × 0.1 秒）\n每 10 秒 $" +
          (grid.water + grid.power) +
          " · 累計 $" +
          u.billed,
      );
      text(
        status,
        (u.wear >= lifespan
          ? "主機故障"
          : u.shut
            ? "主機停用"
            : "距檢修 " + sec(lifespan - u.wear)) +
          " · 備援 " +
          sec(u.backup),
      );
      if (lastGrid !== grid) {
        lastGrid = grid;
        list.replaceChildren();
        buttons = grid.sites.map((site) => {
          const b = document.createElement(
            site.issue === "缺管線" ? "button" : "p",
          );
          if (b instanceof HTMLButtonElement) {
            b.className = "deck";
            b.onclick = () => quote(site);
          }
          list.append(b);
          return b;
        });
      }
      grid.sites.forEach((s, i) => {
        const condition =
          s.kind === "淨水泵"
            ? " · 水質 " +
              (100 - Math.max(...s.cells.map((c) => u.waterLoss[c] ?? 0)))
            : "";
        text(
          buttons[i],
          s.kind +
            " " +
            coord(s.p) +
            "　水 " +
            s.water +
            " 電 " +
            s.power +
            "\n" +
            (s.issue === "缺管線" ? "缺管線 · 檢視報價" : s.issue || "供應中") +
            condition,
        );
      });
      backup.disabled = !!u.backup;
      repair.disabled = !u.wear;
      text(repair, u.wear >= lifespan ? "維修 $60" : "保養 $35");
    };
    refresh();
  }
  home();
  return () => refresh();
}
