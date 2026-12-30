import { width as sideOf, tileAt } from "./board.ts";
import { N, x, z, type World } from "./world.ts";
import {
  decodeDrawing,
  drawingLimit,
  location,
  quote,
  site,
  trace,
  turn,
  type Drawing,
} from "./plots.ts";

const shelf = Array.from({ length: 12 }, (_, i) => "biosphere.layout.1." + i);
const symbols = {
  草地: "坡",
  池塘: "水",
  林木: "林",
  圍欄: "牆",
  工作門: "門",
  食臺: "食",
  步道: "路",
  棧橋: "橋",
  繫留坪: "球",
  員工道: "勤",
  茶屋: "茶",
  禮品店: "禮",
  驛站: "驛",
  觀景臺: "觀",
  入口: "入",
};
const make = <T extends keyof HTMLElementTagNameMap>(name: T, text = "") => {
  const el = document.createElement(name);
  el.textContent = text;
  return el;
};
type Hooks = {
  world: () => World;
  notify: (msg: string) => void;
  commit: (w: World) => void;
  back: () => void;
};
export class DraftPanel {
  private hooks: Hooks;
  private panel: HTMLElement;
  private board?: Drawing;
  private origin?: number;
  private pending?: (p: number) => void;
  private pickSequence = 0;
  constructor(panel: HTMLElement, hooks: Hooks) {
    this.panel = panel;
    this.hooks = hooks;
  }
  leave() {
    this.pending = undefined;
    this.pickSequence++;
  }
  pick(p: number) {
    this.pending?.(p);
  }
  private listen(msg: string, fn: (p: number) => void) {
    this.hooks.notify(msg);
    this.pending = fn;
    this.panel.hidden = true;
  }
  open() {
    this.board = undefined;
    this.origin = undefined;
    this.render();
  }
  private show(d: Drawing) {
    this.board = d;
    this.origin = undefined;
    this.render();
  }
  private render(message = "") {
    this.leave();
    const token = this.pickSequence;
    const { panel, hooks } = this;
    panel.hidden = false;
    const box = make("div");
    box.className = "layout-kit";
    panel.replaceChildren(box);
    panel.scrollTop = 0;
    const button = (label: string, action: () => void, primary = false) => {
      const b = make("button", label);
      b.onclick = () => {
        if (token === this.pickSequence) action();
      };
      if (primary) b.className = "on";
      box.append(b);
      return b;
    };
    const info = make("p", message);
    info.setAttribute("role", "status");
    info.hidden = !message;
    box.append(info);
    const warn = (s: string) => {
      info.hidden = false;
      info.textContent = s;
      panel.scrollTop = 0;
    };
    const board = this.board,
      origin = this.origin;
    hooks.notify(
      !board
        ? "藍圖工作室 · 暫停中"
        : origin === undefined
          ? "圖面預覽 · 尚未施工"
          : "園區預覽 · 確認後才扣款",
    );
    if (!board) {
      box.append(
        make(
          "p",
          "自訂藍圖 · 暫停編輯\n選兩角記錄設施及地形。平地、入口、個體及庫存不會複製。",
        ),
      );
      button(
        "框選兩角",
        () => {
          this.listen("點選第一角 · 按建造可取消", (a) => {
            this.listen(
              "從 " + location(a) + " 選對角 · 點同格可選一格",
              (b) => {
                try {
                  this.show(trace(hooks.world(), a, b, "園林片段", "匿名園長"));
                } catch (err) {
                  this.render((err as Error).message);
                }
              },
            );
          });
        },
        true,
      );
      button("匯入藍圖", () => {
        const input = make("input");
        input.type = "file";
        input.accept = ".json,application/json";
        input.onchange = async () => {
          const file = input.files?.[0];
          if (!file) return;
          try {
            if (file.size > drawingLimit) throw Error("藍圖超過 32 KB");
            const data = decodeDrawing(await file.text());
            if (token === this.pickSequence) this.show(data);
          } catch (e) {
            if (token === this.pickSequence) warn((e as Error).message);
          }
        };
        input.click();
      });
      button("返回建造", hooks.back);
      box.append(make("hr"));
      let count = 0;
      try {
        for (const id of shelf) {
          const raw = localStorage.getItem(id);
          if (raw === null) continue;
          count++;
          const row = make("div");
          row.className = "layout-entry";
          try {
            const saved = decodeDrawing(raw);
            const load = button(
              saved.name +
                " · " +
                saved.width +
                "×" +
                saved.height +
                "\n" +
                saved.author,
              () => this.show(saved),
            );
            row.append(load);
          } catch {
            row.append(make("span", "無法讀取 · 已保留"));
          }
          const del = button("移除", () => {
            if (confirm("從本機移除這張藍圖？已施工的地塊不受影響。")) {
              try {
                if (localStorage.getItem(id) !== raw)
                  return this.render("藍圖已變更，請重新選取");
                localStorage.removeItem(id);
                this.render("已移除");
              } catch {
                warn("無法變更本機藍圖");
              }
            }
          });
          row.append(del);
          box.append(row);
        }
        box.append(
          make(
            "p",
            "此瀏覽器已保存 " +
              count +
              " / " +
              shelf.length +
              " 張，跨裝置請先匯出。",
          ),
        );
      } catch {
        warn("本機儲存不可用，可直接匯入或匯出。");
      }
      return;
    }
    const world = hooks.world();
    const preview =
      origin === undefined ? undefined : quote(world, board, origin);
    box.append(
      make(
        "p",
        board.name +
          " · " +
          board.author +
          "\n" +
          board.width +
          " × " +
          board.height +
          " · " +
          board.plots.length +
          " 格" +
          (origin === undefined
            ? " · 左下角為定位格"
            : " · 定位 " + location(origin)),
      ),
    );
    if (preview?.error) warn(preview.error);
    if (preview?.world) {
      if (preview.utilityNotice) warn(preview.utilityNotice);
      const state = JSON.stringify(world);
      button(
        "確認施工 $" + preview.cost,
        () => {
          if (world !== hooks.world() || state !== JSON.stringify(world)) {
            this.render("園區已變動，請重新確認");
            return;
          }
          hooks.commit(preview.world);
        },
        true,
      );
    }
    button(
      origin === undefined ? "選擇落點" : "重新選點",
      () => {
        this.listen("點選藍圖左下格 · 下一步預覽，不扣款", (p) => {
          this.origin = p;
          this.render();
        });
      },
      origin === undefined,
    );
    button("旋轉 90°", () => {
      this.board = turn(board);
      this.render();
    });
    button("取消", () => this.open());
    const N=sideOf(world);const width = origin === undefined ? board.width : N,
      height = origin === undefined ? board.height : N;
    const grid = make("div");
    grid.className = "layout-map";
    grid.style.gridTemplateColumns = "repeat(" + width + ",1fr)";
    const plots = new Map(
      board.plots.map((plot) => [site(origin??0,plot.col,plot.row,N), plot]),
    );
    for (let row = height - 1; row >= 0; row--)
      for (let col = 0; col < width; col++) {
        const i = tileAt(col,row),
          plot = plots.get(i),
          existing = origin === undefined ? "草地" : world.land[i].type;
        const label = plot
          ? plot.bush ? "叢" : plot.surface && plot.type==="草地" ? "地" : symbols[plot.type]
          : existing === "草地"
            ? ""
            : symbols[existing];
        const span = make("span", label);
        if (i === (origin ?? 0)) span.classList.add("pin");
        if (plot) {
          span.classList.add(existing === "草地" ? "plan" : "conflict");
          span.title = location(i) + " " + [plot.type,plot.surface,plot.bush].filter(Boolean).join(" · ") + " · 高度 " + plot.h;
        }
        grid.append(span);
      }
    box.append(grid);
    if (origin !== undefined) {
      const moves = make("div");
      moves.className = "layout-move";
      for (const [symbol, dir, dx, dz] of [
        ["←", "左", -1, 0],
        ["→", "右", 1, 0],
        ["↑", "上", 0, 1],
        ["↓", "下", 0, -1],
      ] as const) {
        const c = x(origin) + dx,
          r = z(origin) + dz;
        const shift = button(symbol, () => {
          this.origin = tileAt(c,r);
          this.render();
          this.panel
            .querySelector<HTMLButtonElement>(
              '[aria-label="向' + dir + '移一格"]',
            )
            ?.focus();
        });
        shift.setAttribute("aria-label", "向" + dir + "移一格");
        shift.disabled = c < 0 || r < 0 || c >= N || r >= N;
        moves.append(shift);
      }
      box.append(moves);
    }
    if (preview?.world)
      box.append(
        make("p", "施工後餘額 $" + preview.world.cash + " · 全圖已含整地費用"),
      );
    box.append(
      make(
        "p",
        origin === undefined
          ? "銅框為定位格。高度按原圖整地。"
          : "入口朝下 · 深綠預定地 · 紅色衝突 · 銅框定位格",
      ),
    );
    const report = new Map<string, number>();
    for (const plot of board.plots) {
      const k = [plot.type,plot.surface,plot.bush].filter(Boolean).join(" · ") + (plot.h ? " 高" + plot.h : "");
      report.set(k, (report.get(k) ?? 0) + 1);
    }
    box.append(
      make("p", [...report].map(([kind, n]) => kind + " × " + n).join("、")),
    );
    const field = (key: "name" | "author", label: string) => {
      const el = make("label", label);
      const input = make("input");
      input.maxLength = 32;
      input.value = board[key];
      input.onkeydown = (e) => e.stopPropagation();
      input.oninput = () => {
        board[key] = input.value;
      };
      el.append(input);
      box.append(el);
    };
    field("name", "名稱");
    field("author", "署名");
    function serialize() {
      const raw = JSON.stringify(board);
      try {
        decodeDrawing(raw);
        return raw;
      } catch (e) {
        warn((e as Error).message);
      }
    }
    button("保存藍圖", () => {
      const raw = serialize();
      if (!raw) return;
      try {
        for (const id of shelf)
          if (localStorage.getItem(id) === raw) return warn("已在本機保存");
        const id = shelf.find((id) => localStorage.getItem(id) === null);
        if (!id) return warn("本機已滿，請匯出或移除其他藍圖");
        localStorage.setItem(id, raw);
        this.render("已保存在此瀏覽器");
      } catch {
        warn("無法寫入本機，請匯出備份");
      }
    });
    button("匯出藍圖", () => {
      const raw = serialize();
      if (!raw) return;
      const a = make("a");
      a.download = "霧溪谷-自訂藍圖.json";
      a.href = URL.createObjectURL(
        new Blob([raw], { type: "application/json" }),
      );
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    });
  }
}
