import { width as sideOf } from "./board.ts";
import { bushes } from "./shrubs.ts";
import { finishes } from "./surface.ts";
import { formations } from "./woodland.ts";
import {
  Color3,
  Mesh,
  StandardMaterial,
  VertexData,
  Constants,
} from "@babylonjs/core";
import type { view } from "./view.ts";
import { location } from "./plots.ts";
import { x, z, type World } from "./world.ts";
import { center, pitch, step } from "./terrain.ts";
import {
  quoteBrush,
  shiftBrush,
  shapes,
  strokes,
  type Brush,
  type BrushQuote,
} from "./brush.ts";

type View = Awaited<ReturnType<typeof view>>;
type Hooks = {
  view: () => View;
  world: () => World;
  notify: (s: string) => void;
  back: () => void;
  commit: (w: World) => void;
};

// A single overlay mesh marks the selected cells, errors and untouched
// gaps. Use world space so the outline stays attached during pinch and pan.
export function mark(
  v: View,
  cells: number[],
  q?: Pick<BrushQuote, "errors" | "changed"> & {wall?:number[]},
) {
  const positions: number[] = [],
    indices: number[] = [],
    colors: number[] = [];
  const affected = new Set(q?.changed ?? cells);
  for (const p of cells) {
    const base = v.position(p);
    const tint = q?.errors.has(p)
      ? [1, 0.18, 0.11]
      : q?.wall?.includes(p) ? [0.42,0.66,1] : affected.has(p)
        ? [1, 0.81, 0.24]
        : [0.63, 0.89, 0.83];
    const offset = positions.length / 3;
    for (const radius of [1.46, 1.33])
      for (const [sx, sz] of [
        [-1, -1],
        [-1, 1],
        [1, 1],
        [1, -1],
      ]) {
        positions.push(
          base.x + sx * radius,
          base.y + 0.098,
          base.z + sz * radius,
        );
        colors.push(...tint, affected.has(p) ? 0.93 : 0.44);
      }
    for (let i = 0; i < 4; i++) {
      const a = offset + i,
        b = offset + ((i + 1) % 4);
      indices.push(a, b, a + 4, a + 4, b, b + 4);
    }
  }
  const m = new Mesh("brush-range", v.scene),
    mat = new StandardMaterial("brush-outline", v.scene);
  Object.assign(new VertexData(), { positions, indices, colors }).applyToMesh(
    m,
  );
  mat.disableLighting = true;
  mat.emissiveColor = Color3.White();
  mat.backFaceCulling = false;
  mat.depthFunction = Constants.ALWAYS;
  mat.disableDepthWrite = true;
  m.material = mat;
  m.hasVertexAlpha = true;
  m.isPickable = false;
  m.renderingGroupId = 1;
  return m;
}
// A canvas tap can open controls beneath the releasing finger. Ignore
// synthetic clicks on a new button unless the press began on that button.
// Keyboard and assistive activations have no pointer click count.
export function constructionButton(el: HTMLButtonElement, run: () => void) {
  let pressed = false;
  el.onpointerdown = () => {
    pressed = true;
  };
  el.onpointercancel = () => {
    pressed = false;
  };
  el.onclick = (event) => {
    const accept = pressed || !event.detail;
    pressed = false;
    if (accept) run();
  };
}
const levelName = (h: number) =>
  h === 0 ? "平地" : (h > 0 ? "+" : "") + h + " 階";
const instruction = {
  矩形: "另一個對角",
  圓形: "圓周上的一格",
  連線: "線段終點",
  曲線: "彎曲控制點",
};
export class BrushPanel {
  private panel: HTMLElement;
  private hooks: Hooks;
  private options: Brush = {
    stroke: "抬升",
    shape: "矩形",
    a: 0,
    b: 0,
    level: 0,
  };
  private selection?: BrushQuote;
  private marker?: Mesh;
  private picking: 0 | 1 | 2 | 3 = 0;
  private adjustBend = false;
  private active = false;
  private chosen = false;
  private generation = 0;
  private source = "";
  private comparing = false;
  // Only the renderer receives this copy. The clock, saves, history and
  // ledger continue to use the actual park until the player confirms.
  preview?: World;
  constructor(panel: HTMLElement, hooks: Hooks) {
    this.panel = panel;
    this.hooks = hooks;
  }
  open() {
    this.active = true;
    this.options = { stroke: "抬升", shape: "矩形", a: 0, b: 0, level: 0 };
    this.show();
  }
  leave(commit = false) {
    if (!this.active) return;
    this.adjustBend = false;
    this.active = false;
    this.generation++;
    this.marker?.dispose(false, true);
    this.marker = undefined;
    this.picking = 0;
    this.chosen = false;
    this.source = "";
    this.selection = undefined;
    this.panel.classList.remove("brush-kit", "brush-live");
    if (this.comparing && !commit) this.restore();
    this.comparing = false;
    this.preview = undefined;
  }
  private restore() {
    const v = this.hooks.view();
    if (this.preview) {
      this.preview = undefined;
      v.rebuild();
    }
    v.focus();
    this.comparing = false;
  }
  private listen() {
    this.marker?.dispose(false, true);
    this.marker = undefined;
    this.picking = 1;
    this.panel.hidden = true;
    this.hooks.notify(
      this.options.shape === "圓形"
        ? "點選圓心"
        : "點選第一格，再點" + instruction[this.options.shape],
    );
  }
  pick(p: number) {
    if (!this.picking) return;
    const b = this.options;
    if (this.picking === 1) {
      b.a = p;
      b.level = this.hooks.world().land[p].h;
      this.picking = 2;
      this.marker = mark(this.hooks.view(), [p]);
      this.hooks.notify(location(p) + " 已選 · 點選" + instruction[b.shape]);
      return;
    }
    if (this.picking === 2 && b.shape === "曲線") {
      b.bend = p;
      this.picking = 3;
      this.marker?.dispose(false, true);
      this.marker = mark(this.hooks.view(), [b.a, p]);
      this.hooks.notify("再點曲線終點 · 弧線向控制點彎曲");
      return;
    }
    if (this.adjustBend) {
      b.bend = p;
      this.adjustBend = false;
    } else b.b = p;
    this.picking = 0;
    this.chosen = true;
    this.show();
  }
  private compare(after: boolean, frame = false) {
    const v = this.hooks.view(),
      q = this.selection!;
    this.comparing = true;
    this.preview = after ? q.world : undefined;
    this.marker?.dispose(false, true);
    this.marker = undefined;
    v.rebuild();
    if (frame) {
      v.focus();
      const cols = q.cells.map(x),
        rows = q.cells.map(z);
      const x0 = Math.min(...cols),
        x1 = Math.max(...cols),
        z0 = Math.min(...rows),
        z1 = Math.max(...rows);
      const width = (x1 - x0 + 1) * pitch,
        depth = (z1 - z0 + 1) * pitch;
      const aspect = v.engine.getAspectRatio(v.cam);
      v.cam.alpha = -Math.PI / 2;
      v.cam.beta = 0.72;
      v.cam.radius = Math.min(
        76,
        Math.max(15, Math.max(width / aspect, depth) * 1.69 + 6),
      );
      v.cam.target.set(
        center((x0 + x1) / 2),
        step * this.options.level,
        center((z0 + z1) / 2),
      );
    }
    this.show();
  }
  private submit() {
    const w = this.hooks.world();
    if (this.source !== JSON.stringify(w)) {
      this.restore();
      this.show();
      this.hooks.notify("園區已更新，請核對新報價");
      return;
    }
    const q = quoteBrush(w, this.options);
    if (!q.world) {
      this.restore();
      this.show();
      return;
    }
    this.leave(true);
    this.hooks.commit(q.world);
  }
  private show() {
    const root = this.panel,
      b = this.options,
      w = this.hooks.world(),
      generation = ++this.generation;
    const make = <T extends keyof HTMLElementTagNameMap>(
      tag: T,
      s: string,
      wrap: HTMLElement = root,
    ) => {
      const el = document.createElement(tag);
      el.textContent = s;
      wrap.append(el);
      return el;
    };
    const btn = (
      s: string,
      fn: () => void,
      active = false,
      parent: HTMLElement = root,
    ) => {
      const el = make("button", s, parent);
      el.classList.toggle("on", active);
      constructionButton(el, () => {
        if (this.active && generation === this.generation) fn();
      });
      return el;
    };
    root.replaceChildren();
    root.hidden = false;
    root.scrollTop = 0;
    root.classList.add("brush-kit");
    root.classList.toggle("brush-live", this.comparing);
    if (this.comparing) {
      const q = this.selection!;
      make("strong", this.preview ? "施工預覽" : "原始地景");
      btn(this.preview ? "比較原景" : "查看完工", () =>
        this.compare(!this.preview),
      );
      btn("返回調整", () => {
        this.restore();
        this.show();
      });
      if (this.preview) btn("整區施工 $" + q.price, () => this.submit(), true);
      this.hooks.notify(
        "尚未施工 · " + b.stroke + " " + q.changed.length + " 格",
      );
      return;
    }
    this.marker?.dispose(false, true);
    this.marker = undefined;
    if (this.chosen) {
      this.source = JSON.stringify(w);
      const q = (this.selection = quoteBrush(w, b));
      this.marker = mark(this.hooks.view(), q.cells, q);
      make(
        "strong",
        b.shape +
          " · " +
          location(b.a) +
          " 至 " +
          location(b.b) +
          " · " +
          b.stroke,
      );
      const summary = make(
        "p",
        "選取 " +
          q.cells.length +
          " 格 · 變更 " +
          q.changed.length +
          " 格" +
          (b.stroke === "平整" || b.stroke === "蓄水" || b.stroke === "調水位"
            ? " · " + levelName(b.level)
            : ""),
      );
      if (q.world)
        summary.textContent +=
          "\n總計 $" +
          q.price +
          "（整地 $" +
          q.earth +
          "）· 餘 $" +
          q.world.cash;
      for (const [p, error] of [...q.errors].slice(0, 2))
        make("small", location(p) + " · " + error).setAttribute(
          "role",
          "alert",
        );
      if (q.errors.size > 2)
        make("small", "另有 " + (q.errors.size - 2) + " 格受限，請改選範圍。");
      for (const warning of q.warnings.slice(0, 3)) make("small", warning);
      if (q.world) {
        btn("預覽地景", () => this.compare(true, true));
        btn("整區施工 $" + q.price, () => this.submit(), true);
      }
      if (b.shape === "曲線")
        btn("改彎度", () => {
          this.picking = 3;
          this.panel.hidden = true;
          this.hooks.notify("點選新的彎曲控制點");
          this.adjustBend = true;
        });
      btn("重選範圍", () => this.listen());
      const moves = make("div", "");
      moves.className = "brush-controls";
      for (const [label, dx, dz] of [
        ["←", -1, 0],
        ["↑", 0, 1],
        ["↓", 0, -1],
        ["→", 1, 0],
      ] as const) {
        const target = shiftBrush(b,dx,dz,sideOf(this.hooks.world()));
        btn(
          label,
          () => {
            if (target) {
              this.options = target;
              this.show();
            }
          },
          false,
          moves,
        ).disabled = !target;
      }
      if (b.stroke === "蓄水" || b.stroke === "平整" || b.stroke === "調水位") {
        const level = make("div", "");
        level.className = "brush-controls";
        btn(
          "降一階",
          () => {
            b.level--;
            this.show();
          },
          false,
          level,
        ).disabled = b.level <= -3;
        make("b", levelName(b.level), level);
        btn(
          "升一階",
          () => {
            b.level++;
            this.show();
          },
          false,
          level,
        ).disabled = b.level >= 3;
      }
    } else {
      make("strong", "區域筆刷");
      make(
        "p",
        "曲線依序點起點、控制點、終點，其他形狀點兩格。高度預設取第一格，報價時可調整。",
      );
    }
    if (b.stroke === "灌叢") {
      make(
        "small",
        "每格山蕨 $15、金葉 $22、白花 $26、移除 $4。種在草地或林下，不擋觀景。介於聲源和動物間可減噪，與樹木不疊加。",
      );
      const choices = make("div", "");
      choices.className = "brush-tools";
      for (const bush of [...bushes, "移除灌叢"] as const)
        btn(
          bush,
          () => {
            b.bush = bush;
            this.show();
          },
          (b.bush ?? "山蕨") === bush,
          choices,
        );
    }
    if (b.stroke === "地表") {
      make(
        "small",
        "草地與林下外觀 · 薄鋪 $6、厚鋪 $10、恢復原貌 $2／格。不改變棲地條件。",
      );
      const choices = make("div", "");
      choices.className = "brush-tools";
      for (const finish of finishes)
        for (const thin of [true, false]) {
          const value = thin ? (`薄${finish}` as const) : finish;
          btn(
            (thin ? "薄鋪" : "厚鋪") + finish,
            () => {
              b.surface = value;
              this.show();
            },
            (b.surface ?? "苔地") === value,
            choices,
          );
        }
      btn(
        "恢復原貌",
        () => {
          b.surface = "原貌";
          this.show();
        },
        b.surface === "原貌",
        choices,
      );
    }
    if (b.stroke === "群落") {
      make(
        "small",
        "每株 $55，略過設施和既有林木。混合林依岸線與高程配樹，濱岸林只種在鄰水一階內。",
      );
      const choices = make("div", "");
      choices.className = "brush-tools";
      for (const formation of formations)
        btn(
          formation,
          () => {
            b.formation = formation;
            this.show();
          },
          (b.formation ?? "混合林") === formation,
          choices,
        );
      for (const density of [1, 2, 3] as const)
        btn(
          ["", "疏林", "中密", "密林"][density],
          () => {
            b.density = density;
            this.show();
          },
          (b.density ?? 2) === density,
          choices,
        );
      btn(
        "換配置",
        () => {
          b.pattern = ((b.pattern ?? 0) + 1) % 100;
          this.show();
        },
        false,
        choices,
      );
      btn(
        b.protectViews === false ? "容許遮擋" : "保留視線",
        () => {
          b.protectViews = b.protectViews === false;
          this.show();
        },
        b.protectViews !== false,
      );
      make(
        "small",
        "配置 " +
          ((b.pattern ?? 0) + 1) +
          " · 保留視線會避開觀景臺與目前可見動物之間的格子。",
      );
    }
    const tools = make("div", "");
    tools.className = "brush-tools";
    for (const stroke of strokes)
      btn(
        stroke,
        () => {
          b.stroke = stroke;
          this.show();
        },
        b.stroke === stroke,
        tools,
      );
    for (const shape of shapes)
      btn(
        shape,
        () => {
          if (shape !== b.shape) delete b.bend;
          b.shape = shape;
          if (this.chosen && shape === "曲線" && b.bend === undefined) {
            this.adjustBend = true;
            this.picking = 3;
            this.panel.hidden = true;
            this.hooks.notify("點彎曲控制點，保留原起終點");
            return;
          }
          this.show();
        },
        b.shape === shape,
      );
    if (b.shape === "曲線" || b.shape === "連線") {
      for (const width of [1, 3] as const)
        btn(
          width + " 格寬",
          () => {
            b.width = width;
            this.show();
          },
          (b.width ?? 1) === width,
        );
    }
    if (b.stroke === "調水位" || b.stroke === "退水")
      make(
        "p",
        "只處理無動物的人工池。調水位請圈住整池，含拆除、整地與重新蓄水。退水後保留原高度。",
      );
    if (!this.chosen) btn("圈選範圍", () => this.listen(), true);
    btn("取消筆刷", () => this.hooks.back());
    make(
      "p",
      "疏植採交錯排列。柔化每次把高低差往鄰格平均移一階。金框是施工範圍，灰綠框略過，紅框需修正。",
    );
    this.hooks.notify(
      this.chosen ? "暫停中 · 確認前不扣款" : "地景筆刷 · 已暫停",
    );
  }
}
