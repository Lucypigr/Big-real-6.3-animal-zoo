import { crewBenefit } from "./staffRoad.ts";
import { mark, constructionButton } from "./brushPanel.ts";
import { modes, estimateRoad, type Road, type Estimate } from "./roads.ts";
import { location } from "./plots.ts";
import { gate, x, z, type World } from "./world.ts";
import { pitch, center } from "./terrain.ts";
import type { view } from "./view.ts";
type View = Awaited<ReturnType<typeof view>>;
type Hooks = {
  world: () => World;
  view: () => View;
  note: (s: string) => void;
  back: () => void;
  commit: (w: World) => void;
};
export class RoadsPanel {
  preview?: World;
  private panel: HTMLElement;
  private h: Hooks;
  private marker?: ReturnType<typeof mark>;
  private owner?: World;
  private plan: Road = { points: [], mode: "避障", tool: "步道", width: 1 };
  private selection?: Estimate;
  private source = "";
  private bending = false;
  private awaiting: "起點" | "終點" | "工作門" | "" = "";
  private generation = 0;
  constructor(panel: HTMLElement, h: Hooks) {
    this.panel = panel;
    this.h = h;
  }
  open() {
    this.owner = this.h.world();
    this.bending = false;
    this.plan = { points: [], mode: "避障", tool: "步道", width: 1 };
    this.show();
  }
  private cleanup() {
    this.marker?.dispose(false, true);
    this.marker = undefined;
    if (this.preview) {
      this.preview = undefined;
      this.h.view().rebuild();
    }
  }
  leave() {
    if (!this.owner) return;
    this.generation++;
    this.owner = undefined;
    this.source = "";
    this.selection = undefined;
    this.awaiting = "";
    this.cleanup();
    this.panel.classList.remove("brush-kit", "brush-live");
  }
  private listen(what: "起點" | "終點" | "工作門") {
    this.cleanup();
    this.awaiting = what;
    this.panel.hidden = true;
    const cells =
      what === "起點"
        ? []
        : this.selection?.cells.length
          ? this.selection.cells
          : this.plan.points;
    if (cells.length) this.marker = mark(this.h.view(), cells);
    this.h.note(
      what === "終點" &&
        this.plan.mode === "曲線" &&
        (this.bending || this.plan.points.length % 2)
        ? "點選控制點 · 路線向這格彎曲"
        : what === "工作門"
          ? "點亮框中的圍欄直段放置工作門"
          : what === "終點" && this.plan.mode === "矩形"
            ? "點另一個對角"
            : "點選" + what + " · 建造可取消",
    );
  }
  pick(p: number) {
    if (!this.awaiting) return;
    const b = this.plan;
    if (this.awaiting === "起點") {
      this.selection = undefined;
      b.points = [p];
      delete b.door;
      this.listen("終點");
      return;
    }
    if (this.bending) {
      b.points[b.points.length - 2] = p;
      this.bending = false;
    } else if (this.awaiting === "終點") {
      b.points.push(p);
      if (b.mode === "曲線" && b.points.length % 2 === 0) {
        this.selection = undefined;
        this.listen("終點");
        return;
      }
    } else b.door = p;
    this.awaiting = "";
    this.show();
  }
  private compare() {
    const q = this.selection!;
    if (!q.world) return;
    this.cleanup();
    this.preview = q.world;
    const v = this.h.view(),
      cols = q.cells.map(x),
      rows = q.cells.map(z);
    v.rebuild();
    v.focus();
    const x0 = Math.min(...cols),
      x1 = Math.max(...cols),
      z0 = Math.min(...rows),
      z1 = Math.max(...rows);
    v.cam.target.set(center((x0 + x1) / 2), 0, center((z0 + z1) / 2));
    v.cam.alpha = -Math.PI / 2;
    v.cam.beta = 0.64;
    v.cam.radius = Math.min(
      76,
      Math.max(
        15,
        Math.max((x1 - x0 + 1) / v.engine.getAspectRatio(v.cam), z1 - z0 + 1) *
          pitch *
          1.8 +
          8,
      ),
    );
    if (this.plan.tool === "棧橋") {
      v.cam.beta = 1.06;
      v.cam.alpha = (x0 === x1 ? 0 : -Math.PI / 2) + 0.39;
      v.cam.target.y = q.world.land[q.cells[0]].h * 0.52;
      v.cam.radius = Math.max(
        11,
        (Math.max(x1 - x0, z1 - z0) * pitch * 1.5) /
          v.engine.getAspectRatio(v.cam) +
          5,
      );
    }
    this.show();
  }
  private submit() {
    const w = this.h.world();
    const q = estimateRoad(w, this.plan);
    if (
      !q.world ||
      this.owner !== w ||
      JSON.stringify(w) !== this.source ||
      this.selection?.price !== q.price
    ) {
      this.cleanup();
      this.show();
      this.h.note("園區有變動，請重新核對");
      return;
    }
    this.preview = undefined;
    this.leave();
    this.h.commit(q.world);
  }
  private show() {
    const root = this.panel,
      b = this.plan,
      gen = ++this.generation;
    root.replaceChildren();
    root.hidden = false;
    root.scrollTop = 0;
    root.classList.add("brush-kit");
    root.classList.toggle("brush-live", !!this.preview);
    const button = (name: string, fn: () => void, pressed?: boolean) => {
      const el = document.createElement("button");
      el.textContent = name;
      if (pressed !== undefined) {
        el.classList.toggle("on", pressed);
        el.setAttribute("aria-pressed", String(pressed));
      }
      constructionButton(el, () => {
        if (gen === this.generation && this.owner) fn();
      });
      root.append(el);
      return el;
    };
    const text = (tag: "p" | "small" | "strong", s: string) => {
      const el = document.createElement(tag);
      el.textContent = s;
      root.append(el);
      return el;
    };
    const bridge = b.tool === "棧橋";
    const build = (q: Estimate) =>
      button(
        (bridge && q.warning?.startsWith("拆除")
          ? "整橋拆除 $"
          : "整段施工 $") + q.price,
        () => this.submit(),
        true,
      );
    if (this.preview) {
      text(
        "strong",
        "預覽 · " + b.tool + " " + this.selection!.changed.length + " 格",
      );
      button("返回調整", () => {
        this.cleanup();
        this.h.view().focus();
        this.show();
      });
      build(this.selection!);
      this.h.note("尚未扣款 · 可旋轉及縮放");
      return;
    }
    this.cleanup();
    const chosen = b.points.length >= 2;
    if (chosen) {
      const w = this.h.world();
      this.source = JSON.stringify(w);
      const q = (this.selection = estimateRoad(w, b));
      if (q.cells.length) this.marker = mark(this.h.view(), q.cells, q);
      text(
        "strong",
        b.tool +
          " · " +
          location(b.points[0]) +
          " 至 " +
          location(b.points.at(-1)!) +
          " · " +
          (bridge ? "直跨" : b.mode),
      );
      if (q.errors.size) {
        for (const [p, msg] of [...q.errors].slice(0, 2))
          text("small", location(p) + " · " + msg).setAttribute(
            "role",
            "alert",
          );
        if (q.errors.size > 2)
          text("small", "另有 " + (q.errors.size - 2) + " 處受限");
      }
      if (q.world) {
        if (b.tool === "員工道") text("small", crewBenefit(q.world));
        text(
          "p",
          "施工 " +
            q.changed.length +
            " 格 · 沿用 " +
            (q.cells.length - q.changed.length) +
            " 格 · 高差 " +
            q.slopes +
            " 處\n總計 $" +
            q.price +
            " · 餘額 $" +
            q.world.cash,
        );
        if (q.warning) text("small", q.warning);
        button("預覽路線", () => this.compare());
        build(q);
      }
      if (b.tool === "圍欄") {
        button(b.door === undefined ? "加工作門" : "改放工作門", () =>
          this.listen("工作門"),
        );
        if (b.door !== undefined)
          button("移回圍欄", () => {
            delete b.door;
            this.show();
          });
      }
      if (!bridge && b.mode !== "矩形") {
        button("追加一段", () => this.listen("終點")).disabled =
          b.points.length >= w.land.length;
        if (b.mode === "曲線")
          button("改彎度", () => {
            this.bending = true;
            delete b.door;
            this.listen("終點");
          });
        if (b.points.length > (b.mode === "曲線" ? 3 : 2))
          button("收回末段", () => {
            b.points.pop();
            if (b.mode === "曲線") b.points.pop();
            delete b.door;
            this.show();
          });
      }
      button("重選終點", () => {
        b.points.pop();
        delete b.door;
        this.selection = undefined;
        this.listen("終點");
      });
      button("重新起線", () => {
        b.points = [];
        delete b.door;
        this.selection = undefined;
        this.show();
      });
      root.append(document.createElement("hr"));
    } else {
      text(
        "strong",
        b.mode === "曲線" ? "曲線 · 起點、控制點、終點" : "路線施工 · 點選兩格",
      );
      button(
        "連續步道",
        () => {
          b.tool = "步道";
          this.show();
        },
        b.tool === "步道",
      );
      button(
        "連續圍欄",
        () => {
          b.tool = "圍欄";
          b.width = 1;
          this.show();
        },
        b.tool === "圍欄",
      );
      button(
        "連續員工道",
        () => {
          b.tool = "員工道";
          b.width = 1;
          this.show();
        },
        b.tool === "員工道",
      );
      button(
        "跨水棧橋",
        () => {
          b.tool = "棧橋";
          b.width = 1;
          b.mode = "沿線";
          this.show();
        },
        bridge,
      );
      if (b.tool !== "圍欄")
        button("從入口起線", () => {
          b.points = [gate];
          this.listen("終點");
        });
      button("自選起點", () => this.listen("起點"));
      text(
        "small",
        bridge
          ? "點選直線兩岸同高的步道、入口或草地。中間需為同階水面或更低的空地。選原橋兩岸可拆除。"
          : "避障會繞過占用與陡坡。沿線以相鄰格接近直線，先橫與先直可指定折角，矩形請點對角。",
      );
    }
    if (!bridge)
      for (const m of modes)
        button(
          m,
          () => {
            if (chosen && m === "曲線" && b.mode !== m) {
              b.mode = m;
              delete b.door;
              b.points = [b.points[0], b.points[0], b.points.at(-1)!];
              this.bending = true;
              this.listen("終點");
              return;
            }
            if (b.mode === "曲線" && m !== b.mode)
              b.points = b.points.filter((_, i) => i % 2 === 0);
            b.mode = m;
            delete b.door;
            this.show();
          },
          m === b.mode,
        ).disabled =
          (m === "矩形" || (m === "曲線" && b.mode !== m)) &&
          b.points.length > 2;
    if (b.tool === "步道")
      for (const width of [1, 3] as const)
        button(
          width + " 格寬",
          () => {
            b.width = width;
            this.show();
          },
          b.width === width,
        );
    button("取消路線", this.h.back);
    text(
      "small",
      bridge
        ? "每格 $95，兩岸空地自動鋪路每格 $20。至少一側須接通入口。整橋拆除每格 $10。"
        : b.tool === "步道"
          ? "每格 $20，路線需接回入口。三格寬向兩側各加一道，請檢查路肩。"
          : b.tool === "員工道"
            ? "每格 $30。只供員工通行，行經既有步道時沿用公共路段。遊客、接駁車及動物不走員工道。"
            : "圍欄與工作門每格 $45，已建圍欄改門另計。直段可留一扇工作門，供員工穿越。",
    );
    this.h.note(
      chosen ? "金框施工 · 淡框沿用 · 紅框修正" : "暫停中 · 確認後才扣款",
    );
  }
}
