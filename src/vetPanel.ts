import { active } from "./expedition.ts";
import { healthText } from "./journal.ts";
import { gate, x, z, type World } from "./world.ts";
import {
  zones,
  recruit,
  request,
  revoke,
  shift,
  provision,
  isolate,
  type Vet,
} from "./vet.ts";
type Action = (
  name: string,
  run: () => void,
  active?: boolean,
) => HTMLButtonElement;
const coords = (p: number) => x(p) + 1 + ", " + (z(p) + 1);
export function vetStatus(w: World) {
  const v = w.vet;
  if (!v) return "";
  const count = w.animals.filter((a) => a.health < 100).length;
  return (
    "\n獸醫 · " +
    (v.wear === 4
      ? "器材待保養"
      : !v.stock
        ? "待補藥"
        : !v.duty
          ? "排休"
          : v.status) +
    " · 健康受損 " +
    count +
    " 隻"
  );
}
function summary(w: World, v: Vet) {
  const staff = v.staff;
  const target = w.animals.find((a) => a.id === v.target);
  const hold = v.progress
    ? Math.ceil(((v.trained ? 20 : 40) - v.progress) / 10) + " 秒"
    : "";
  return [
    "巡診 · " +
      (v.duty
        ? v.energy < 25 && staff.p === gate
          ? "休息中"
          : v.wear === 4 && staff.p === gate
            ? "需保養"
            : v.status
        : staff.p === gate
          ? "排休"
          : v.status) +
      "　" +
      coords(staff.p),
    (target ? target.species + " #" + target.id + " " + hold + " · " : "") +
      "預約 " +
      v.orders.length +
      " · 體力 " +
      v.energy,
    "藥料 " +
      v.stock +
      "/6 · 器材餘 " +
      (4 - v.wear) +
      " 次 · 累計診察 " +
      v.checks +
      " 次，治療 " +
      v.treatments +
      " 次",
    !v.stock
      ? "缺藥，請排休回入口補藥，或先用照護的手動治療。"
      : "門內需乾地或食臺，無法靠岸時請整修工作門與岸線。",
  ].join("\n");
}
export function vetPanel(
  w: World,
  p: HTMLElement,
  action: Action,
  back: () => void,
  focus: (id: number) => void,
) {
  const section = p.parentElement!;
  let page = "值班",
    message = "",
    key = "",
    selected = 0;
  function set(next: string, info = "") {
    page = next;
    key = "";
    message = info;
    refresh();
  }
  function refresh() {
    const v = w.vet;
    const rows = v
      ? [summary(w, v)]
      : [
          "園區獸醫 · 每 10 秒值勤薪資 $16",
          "聘任含 2 份藥料。診察需抵達個體鄰格，正常健檢不扣藥。每 4 次診察需回站保養。",
          "啟用後，長時間缺水或飢餓可引起虛構病症「棲熱」，鄰格同種有接觸風險。可在個體名單採購接觸防護。",
        ];
    if (active(w, "預防疾病"))
      rows.push("沙盒 · 已預防棲熱。請繼續留意飲食與水質。");
    const a = w.animals.find((a) => a.id === selected);
    const c = v?.cases[selected];
    if (v && page === "值班") {
      const last = v.history.at(-1);
      if (last)
        rows.push(
          "最近 #" + last.id + " · " + last.finding + " · " + last.outcome,
        );
      rows.push(
        "危急個體優先，再依預約與距離派工。每次消耗 25 體力，回站每秒回復 5。工作區依中央走道東西劃分。",
        "待診 " +
          v.orders.length +
          " 隻 · " +
          (v.duty ? "值勤 $16 / 10 秒" : "排休不計薪") +
          (v.auto ? " · 自動派工" : " · 僅預約"),
      );
    } else if (v && page === "整備")
      rows.push(
        "排休即停止計薪並返回入口，保留預約。等獸醫回站後補藥、保養或訓練。" +
          (v.trained
            ? "進階診察 2 秒。"
            : "訓練後診察時間由 4 秒縮短至 2 秒。"),
      );
    else if (v && page === "病歷") {
      rows.push(
        "最近 12 次 · 疾病需根除缺水、缺料或水質異常，治療後若再受損，30 秒後才會自動複診。",
      );
      for (const r of [...v.history].reverse())
        rows.push(
          "#" +
            r.id +
            " · " +
            r.at / 10 +
            " 秒 · " +
            r.finding +
            " · 健康 " +
            healthText(r.before) +
            " · " +
            r.outcome,
        );
    } else if (v && page === "個體" && a) {
      rows.push(
        a.species +
          " #" +
          a.id +
          " · " +
          coords(a.p) +
          " · 健康 " +
          healthText(a.health),
      );
      if (c)
        rows.push(
          "棲熱 · " +
            (c.source ? "接觸 #" + c.source : "長期飲食失衡") +
            " · " +
            (c.isolated
              ? "已阻斷接觸風險，仍需治療"
              : "可先採接觸防護，再安排治療。"),
        );
      else
        rows.push(
          "可預約一般健檢。若體況受損，抵達診察完成時會用 1 份藥料治療。",
        );
    }
    if (message) rows.push(message);
    const text = rows.join("\n");
    if (p.textContent !== text) p.textContent = text;
    const mode = [
      !!v,
      page,
      v?.duty,
      v?.zone,
      v?.auto,
      v?.trained,
      v?.orders.includes(selected),
      v?.target === selected,
      page === "名單"
        ? w.animals.map((b) => [b.id, b.health < 100]).join()
        : "",
      c?.isolated,
    ].join();
    if (key === mode) return;
    key = mode;
    section.replaceChildren(p);
    section.scrollTop = 0;
    if (!v) action("聘請獸醫 $120", () => set(page, recruit(w)), true);
    else if (page === "值班") {
      action("個體名單", () => set("名單"), true);
      action("追蹤獸醫", () => focus(-4));
      action("藥箱整備", () => set("整備"));
      action("病歷", () => set("病歷"));
      action(v.auto ? "改為僅預約" : "恢復自動巡診", () => {
        w.vet!.auto = !w.vet!.auto;
        set(page);
      });
      action("工作區 · " + v.zone, () => {
        w.vet!.zone = zones[(zones.indexOf(w.vet!.zone) + 1) % zones.length];
        set(page, "現有出診結束後按新工作區派工");
      });
    } else if (page === "整備") {
      action("補 3 份藥 $60", () => set(page, provision(w, "補藥")));
      action("保養 $25", () => set(page, provision(w, "保養")));
      if (!v.trained)
        action("訓練 $160", () => set(page, provision(w, "訓練")));
    } else if (page === "名單") {
      const list = [...w.animals].sort((a, b) => a.health - b.health);
      if (!list.length) action("尚無個體 · 返回", () => set("值班"));
      for (const b of list)
        action(
          b.species + " #" + b.id,
          () => {
            selected = b.id;
            set("個體");
          },
          b.health < 100,
        );
    } else if (page === "個體" && a) {
      if (v.orders.includes(selected))
        action("取消預約", () => {
          revoke(w, selected);
          set(page, "已取消，若需停止自動派工請切換僅預約");
        });
      else if (v.target !== selected)
        action(
          "預約巡診",
          () =>
            set(page, request(w, selected) || "已加入預約，請確認當班與工作區"),
          true,
        );
      if (c && !c.isolated)
        action("接觸防護 $15", () => set(page, isolate(w, selected)));
      action("追蹤個體", () => focus(selected));
      action("個體名單", () => set("名單"));
    }
    if (v && (page === "值班" || page === "整備"))
      action(v.duty ? "排休返站" : "開始值班", () => {
        shift(w);
        set(page);
      });
    if (page !== "值班") action("返回值班", () => set("值班"));
    action("返回營運", back);
  }
  refresh();
  return refresh;
}
