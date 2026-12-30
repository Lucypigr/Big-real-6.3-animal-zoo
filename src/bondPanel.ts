import { schooling, neighbours, feedingAlert } from "./shoaling.ts";
import { running, startStudy, studyText } from "./herdStudy.ts";
import { stopStudy } from "./bonds.ts";
import { enableHerd, herds, report } from "./herd.ts";
import type { World } from "./world.ts";
import { companions, setSociety } from "./bonds.ts";
import { disposition } from "./traits.ts";
export function bondPanel(
  w: World,
  p: HTMLElement,
  action: (label: string, fn: () => void) => HTMLButtonElement,
  initial: number | undefined,
  focus: (id: number, peer?: number) => void,
  back: (id?: number) => void,
  changed: () => void,
) {
  const section = p.parentElement!;
  const pick = document.createElement("select");
  pick.setAttribute("aria-label", "觀察個體");
  const status = document.createElement("p");
  const list = document.createElement("div");
  list.id = "companions";
  const help = document.createElement("small");
  help.textContent =
    "啟用後，個性影響主動社交。持續互動滿 1 秒加 16 點，分開每 20 秒淡化 1 點。達 20 點時優先找熟伴，再次相遇可舒緩人聲壓力。";
  section.append(pick, status, list, help);
  const selected = () => w.animals.find((a) => a.id === Number(pick.value));
  const toggle = action("啟用同伴關係", () => {
    setSociety(w, !w.society?.active);
    changed();
    refresh(true);
  });
  const herdInfo = document.createElement("p");
  herdInfo.style.whiteSpace = "pre-line";
  section.append(herdInfo);
  const herdToggle = action("啟用群體帶隊", () => {
    enableHerd(w, !(w.society?.active && w.society.herds));
    changed();
    refresh(true);
  });
  const observe = action("同框看帶隊", () => {
    const a = selected();
    const group = a && herds(w).get(a.id);
    if (!group?.leader || !a) return refresh(true);
    const peer = group.leader === a ? group.order[1].animal : group.leader;
    focus(a.id, peer.id);
  });
  const journal = document.createElement("p");
  journal.style.whiteSpace = "pre-line";
  section.append(journal);
  const record = action("觀察群體 60 秒", () => {
    if (running(w.society?.study)) stopStudy(w);
    else if (!startStudy(w, Number(pick.value))) return refresh(true);
    changed();
    refresh(true);
  });
  const model = document.createElement("small");
  model.textContent =
    "同區至少三隻才成群。由健康成體依體重、個性與熟伴支持排序，離群時優先回到帶隊者附近。此為遊戲行為模型。";
  section.append(model);
  const track = action("追蹤個體", () => {
    const a = selected();
    if (a) focus(a.id);
  });
  action("返回動物清單", () => back(selected()?.id));
  let signature = "",
    last = -1;
  function refresh(force = false) {
    if (!force && w.time - last < 10) return;
    last = w.time;
    const next = w.animals.map((a) => a.id).join(",");
    if (signature !== next) {
      const id = pick.value || String(initial);
      signature = next;
      list.replaceChildren();
      pick.replaceChildren(
        ...w.animals.map(
          (a) => new Option(a.species + " #" + a.id, String(a.id)),
        ),
      );
      if (w.animals.some((a) => a.id === +id)) pick.value = id;
    }
    const a = selected();
    pick.hidden = track.hidden = !a;
    const active = !!w.society?.active;
    const on = active && !!w.society?.herds;
    const group = a && on ? herds(w).get(a.id) : undefined;
    herdToggle.textContent = on ? "停止群體帶隊" : "啟用群體帶隊";
    herdToggle.setAttribute("aria-pressed", String(on));
    observe.hidden = !group?.leader;
    const study = w.society?.study;
    journal.hidden = !study;
    journal.textContent = study ? studyText(study) : "";
    record.hidden = !group?.leader && !running(study);
    record.textContent = running(study)
      ? "中止群體觀察"
      : study
        ? "重新觀察 60 秒"
        : "觀察群體 60 秒";
    const fish = a && schooling(a);
    model.style.display = fish ? "none" : "";
    if (a && fish) {
      const alert = feedingAlert(w, a);
      const count = neighbours(w, a).length;
      const state = !on
        ? "啟用群體帶隊可開啟群游"
        : count < 2
          ? "等待同伴"
          : "群游已啟用";
      herdInfo.textContent =
        state +
        " · 四格水路內 " +
        count +
        " 尾同伴\n同種至少三尾，巡遊時靠攏並跟隨泳向。進食、讓路和休息優先。" +
        (alert ? "\n" + alert : "");
    } else herdInfo.textContent = a ? report(a, group) : "";
    toggle.textContent = active ? "停用並保留關係" : "啟用同伴關係";
    p.textContent = "同伴關係 · " + (active ? "觀察中" : "未啟用");
    if (!a) {
      status.textContent = "請先引進動物";
      list.replaceChildren();
      return;
    }
    const records = companions(w, a.id);
    status.textContent =
      disposition(a).name +
      " · " +
      (a.contact ? "正在接觸 #" + a.contact.peer : a.action) +
      " · " +
      (records.length ? records.length + " 位同伴" : "尚無持續互動") +
      (active ? "" : "。停用時不記錄新互動，交情仍會淡化。");
    const children = new Map(
      [...list.querySelectorAll("button")].map((b) => [
        Number(b.dataset.peer),
        b,
      ]),
    );
    for (const [i, r] of records.entries()) {
      let b = children.get(r.peer);
      if (!b) {
        const id = a.id;
        b = document.createElement("button");
        b.dataset.peer = String(r.peer);
        b.onclick = () => {
          if (
            w.animals.some((t) => t.id === id) &&
            w.animals.some((t) => t.id === r.peer)
          )
            focus(id, r.peer);
        };
      }
      if (list.children[i] !== b)
        list.insertBefore(b, list.children[i] ?? null);
      children.delete(r.peer);
      const label =
        (r.score >= 20 ? "熟伴" : "同伴") +
        " #" +
        r.peer +
        " · " +
        r.score +
        " / 100 · " +
        r.count +
        " 次 · " +
        Math.floor(r.age / 10) +
        " 秒前 · 同框";
      if (b.textContent !== label) b.textContent = label;
    }
    for (const b of children.values()) b.remove();
  }
  pick.onchange = () => {
    list.replaceChildren();
    refresh(true);
  };
  refresh(true);
  return () => refresh();
}
