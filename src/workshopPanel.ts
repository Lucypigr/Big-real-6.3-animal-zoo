import {
  bill,
  align,
  decodeHouse,
  parts,
  planHouse,
  rotateHouse,
  template,
  fits,
  venue,
  type Venue,
  sockets,
  type House,
} from "./workshop.ts";
import { location } from "./plots.ts";
import { toolCost, type World } from "./world.ts";

type Hooks = {
  world: () => World;
  commit: (result: World) => void;
  back: () => void;
  preview: (p?: number, h?: House) => void;
  notify: (s: string) => void;
};

export class WorkshopPanel {
  private panel: HTMLElement;
  private hooks: Hooks;
  private editing: House[] = [];
  private index = 0;
  private p?: number;
  private locating = false;
  private viewing = false;
  private source = "";
  constructor(panel: HTMLElement, hooks: Hooks) {
    this.panel = panel;
    this.hooks = hooks;
  }
  leave() {
    if (this.viewing) this.hooks.preview();
    this.viewing = false;
    this.locating = false;
    this.panel.classList.remove("house-live", "house-kit");
  }
  private get design() {
    return this.editing[this.index];
  }
  private reset(h: House) {
    this.editing = [h];
    this.index = 0;
  }
  private kind: Venue = "茶屋";
  open(kind: Venue = "茶屋") {
    this.kind = kind;
    this.p = undefined;
    this.source = "";
    this.reset(template(kind));
    this.panel.classList.add("house-kit");
    this.listen(true);
  }
  private listen(load: boolean) {
    this.hooks.preview();
    this.load = load;
    this.locating = true;
    this.viewing = false;
    this.panel.hidden = true;
    this.hooks.notify(
      load
        ? "點空地建" + this.kind + "，或點既有" + this.kind + "改裝"
        : "點空地複製或移動未施工的圖樣",
    );
  }
  private load = false;
  pick(p: number) {
    if (!this.locating) return;
    const w = this.hooks.world(),
      c = w.land[p];
    if (c.type !== "草地" && !(this.load && c.type === this.kind))
      return this.hooks.notify(
        this.load ? "請改點空地或" + this.kind : "請點空地",
      );
    this.locating = false;
    this.p = p;
    if (this.load) this.reset(c.house ?? align(w, p, template(this.kind)));
    this.panel.hidden = false;
    this.hooks.notify("暫停中 · 施工前可自由調整");
    this.show();
  }
  private update(next: House) {
    if (JSON.stringify(next) === JSON.stringify(this.design)) return;
    this.editing.splice(this.index + 1);
    this.editing.push(next);
    if (this.editing.length > 48) this.editing.shift();
    this.index = this.editing.length - 1;
    this.show(true);
  }
  private show(preserve = false) {
    const box = this.panel,
      scroll = preserve ? box.scrollTop : 0;
    const w = this.hooks.world(),
      p = this.p!,
      h = this.design,
      c = w.land[p];
    const plan = planHouse(w, p, h);
    box.replaceChildren();
    box.classList.toggle("house-live", this.viewing);
    const make = <T extends keyof HTMLElementTagNameMap>(
      tag: T,
      s: string,
      parent: HTMLElement = box,
    ) => {
      const el = document.createElement(tag);
      el.textContent = s;
      parent.append(el);
      return el;
    };
    const btn = (
      s: string,
      fn: () => void,
      disabled = false,
      parent: HTMLElement = box,
    ) => {
      const b = make("button", s, parent);
      b.onclick = fn;
      b.disabled = disabled;
      return b;
    };
    const commit = (remove = false) => {
      const check = planHouse(this.hooks.world(), p, h, remove);
      if (!check.world) return this.hooks.notify(check.error);
      if (
        remove &&
        !confirm(
          "拆除整座" +
            this.kind +
            "及庫存？支出 $" +
            check.cost +
            "，回收 $" +
            check.refund,
        )
      )
        return;
      this.leave();
      this.hooks.commit(check.world);
    };
    const confirmBuild = () => {
      const b = btn(
        (c.type === this.kind ? "確認改裝" : "確認興建") +
          " $" +
          (plan.cost ?? 0),
        () => commit(),
        !plan.world,
      );
      b.classList.toggle("on", !!plan.world);
    };
    if (this.viewing) {
      this.hooks.preview(p, h);
      btn("返回設計", () => {
        this.viewing = false;
        this.hooks.preview();
        this.show();
      });
      btn("旋轉", () => this.update(rotateHouse(h)));
      if (plan.world) confirmBuild();
      this.hooks.notify(plan.error || "實景預覽 · 可拖移環視");
      return;
    }
    const title = make(
      "strong",
      location(p) +
        " · " +
        this.kind +
        (c.type === this.kind ? "改裝" : "新建") +
        " ／ " +
        ["南", "西", "北", "東"][h.turn] +
        "向",
    );
    title.className = "house-title";
    const totals = bill(h, c.house);
    make(
      "p",
      "支出 $" +
        (totals.cost + (c.type === "草地" ? toolCost(this.kind) : 0)) +
        " · 回收 $" +
        totals.refund +
        (plan.world ? " · 餘 $" + plan.world.cash : ""),
    );
    if (plan.error || plan.issue) {
      const hint = make("p", plan.error || "水電 · " + plan.issue);
      hint.setAttribute("role", "status");
    }
    btn("實景預覽", () => {
      this.viewing = true;
      this.show();
    });
    if (plan.world) confirmBuild();
    btn("旋轉", () => this.update(rotateHouse(h)));
    btn("吸附道路", () => this.update(align(w, p, h)));
    btn("換位置", () => this.listen(false));
    btn(
      "復原部件",
      () => {
        this.index--;
        this.show(true);
      },
      !this.index,
    );
    btn(
      "重做部件",
      () => {
        this.index++;
        this.show(true);
      },
      this.index === this.editing.length - 1,
    );
    const grid = make("div", "");
    grid.className = "house-slots";
    for (const s of sockets) {
      const row = make("label", s, grid);
      const select = make("select", "", row);
      select.setAttribute("aria-label", s);
      for (const [part, cost] of Object.entries(parts[s])) {
        if (!fits(h, s, part)) continue;
        const el = make("option", part + " $" + cost, select);
        el.value = part;
        el.selected = part === h[s];
      }
      select.onchange = () => this.update({ ...h, [s]: select.value });
    }
    btn("兩側同左牆", () => this.update({ ...h, 右牆: h.左牆 }));
    btn("套用涼亭", () =>
      this.update({
        ...h,
        左牆: "敞開",
        右牆: "敞開",
        柱組: "圓木",
        屋面: "拱棚",
        招牌: "吊燈",
        飾面: "赤陶",
      }),
    );
    btn(this.kind === "茶屋" ? "套用茶坊" : "套用標準" + this.kind, () =>
      this.update({ ...template(this.kind), turn: h.turn }),
    );
    make(
      "p",
      "保留前方與兩側客道。" +
        {
          茶屋: "預設每杯 $12，可在茶屋調度調價。沿用排隊、補貨及水電。",
          禮品店: "請至禮品店營運聘員開店、選擇販售品。展示櫃僅供陳列。",
          驛站: "至團體與驛站開放分組入園，供遊客返程飲水、如廁及休息。",
        }[this.kind] +
        "換件回收舊件半價，轉向 $8。",
    );
    const saved = "biosphere.house.1" + (h.kind ? "." + h.kind : "");
    const code = make("textarea", "");
    code.value = this.source;
    code.setAttribute("aria-label", this.kind + "設計碼");
    code.placeholder = "在此貼上設計碼";
    code.maxLength = 2049;
    code.oninput = () => (this.source = code.value);
    const status = make("small", "");
    const restore = (raw: string) => {
      try {
        const next = decodeHouse(raw);
        if (venue(next) !== this.kind) {
          status.textContent = "請至模組" + venue(next) + "匯入此設計";
          return;
        }
        this.update(next);
        this.hooks.notify("已載入設計，確認後才施工");
      } catch {
        status.textContent = "請檢查設計碼版本、部件及大小";
      }
    };
    btn("匯出設計", () => {
      code.value = this.source = JSON.stringify(h);
      code.focus();
      code.select();
      status.textContent = "已選取，請複製分享。只含部件與朝向。";
    });
    btn("匯入設計", () => restore(code.value));
    btn("儲存樣式", () => {
      try {
        localStorage.setItem(saved, JSON.stringify(h));
        status.textContent = "已更新本機常用樣式";
      } catch {
        status.textContent = "裝置無法儲存，可改用匯出";
      }
    });
    btn("讀取樣式", () => {
      try {
        restore(localStorage.getItem(saved) ?? "");
      } catch {
        status.textContent = "裝置無法讀取";
      }
    });
    if (c.house) {
      const rc = bill(undefined, c.house);
      btn("複製至空地", () => this.listen(false));
      btn("拆除 $" + toolCost("拆除") + " · 回收 $" + rc.refund, () =>
        commit(true),
      );
    }
    btn("取消編輯", () => this.hooks.back());
    box.scrollTop = scroll;
  }
}
