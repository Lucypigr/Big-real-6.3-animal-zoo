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
