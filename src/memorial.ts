import { buySupplement, packCost, packSize, lastJournal, due, pedigree, toggleLife } from "./lifetime.ts";
import { describe } from "./journal.ts";
import { describeTraits, profile } from "./traits.ts";
import { pigmentLabel } from "./pigment.ts";
import { sex, vigor } from "./family.ts";
import type { World } from "./world.ts";

type Button = (name: string, click: () => void) => HTMLButtonElement;
export function memorialPanel(
  w: World,
  section: HTMLElement,
  p: HTMLElement,
  action: Button,
  go: (id?: number) => void,
  back: () => void,
  attend: (id: number) => void,
  compare: () => void,
  id?: number,
) {
  const records = w.life?.records ?? [];
  const entry = records.find((r) => r.animal.id === id);
  if (entry) {
    const { animal: a, reason, origin } = entry;
    const at = origin?.at ?? entry.at;
    const children = pedigree(w).filter(
      (b) => b.parents?.dam === a.id || b.parents?.sire === a.id,
    );
    p.textContent = [
      a.species + " #" + a.id + " · " + sex(a) + " · 生命紀念",
      (origin
        ? "於" +
          (origin.park ? "分園 " + origin.park : "本園") +
          " #" +
          origin.id +
          " 第 "
        : "於園區第 ") +
        Math.floor(at / 600) +
        " 分 " +
        Math.floor((at % 600) / 10) +
        " 秒離世 · " +
        reason,
      a.passport
        ? "來自園區 " +
          (a.passport.park || "本園") +
          " · 原編號 #" +
          a.passport.number
        : "",
      "體色 " + pigmentLabel(w, a) + " · 活力 " + vigor(a),
      describeTraits(profile(a)),
      a.parents
        ? "母 #" + a.parents.dam + " · 父 #" + a.parents.sire
        : "引進個體",
      a.farewellAt === undefined ? "" :
        "最後一次安寧訪視 · 離世前 " + Math.ceil((at-a.farewellAt)/10) + " 秒",
      "子代 " + (children.map((b) => "#" + b.id).join("、") || "無"),
    ]
      .filter(Boolean)
      .join("\n");
    action("返回生命紀念簿", () => go());
    action("家譜清單", back);
    for (const r of records)
      if (
        children.includes(r.animal) ||
        [a.parents?.dam, a.parents?.sire].includes(r.animal.id)
      )
        action("親屬紀念 #" + r.animal.id, () => go(r.animal.id));
    const journal = document.createElement("p");
    journal.textContent = [
      "在園足跡",
      ...(lastJournal(w, entry) ?? []).map(
        (e) => Math.floor((at - e.at) / 10) + " 秒前 · " + describe(e),
      ),
    ].join("\n");
    section.append(journal);
    return;
  }
  const active = w.life?.started !== undefined;
  p.textContent =
    "生命紀念簿 · " +
    records.length +
    " 隻\n本園自然壽命" +
    (active ? "已開啟" : "已關閉") +
    "。壽命依物種成長期與活力推算，僅供遊戲。\n開啟後至少有 120 秒緩衝。健康歸零連續 120 秒也會離世，請立即治療。配對及救援中延後判定。離世後保留家譜及足跡，紀念紀錄可隨家系遷園，原園保留遷園日誌。";
  action("家譜清單", back);
  const switcher = action(active ? "關閉自然壽命" : "開啟自然壽命", () => {
    if (!active && switcher.textContent === "開啟自然壽命") {
      switcher.textContent = "確認開啟 · 離世後不會復生";
      return;
    }
    toggleLife(w);
    go();
  });
  const info = document.createElement("p");
  section.append(info);
  for (const { animal: a, reason } of [...records].reverse())
    action(a.species + " #" + a.id + " · " + reason + "紀念", () =>
      go(a.id),
    ).className = "deck";
  const trial = action("急診試算", compare);
  trial.hidden = true;
  const emergency = document.createElement("div");
  section.insertBefore(emergency, info);
  const ration = document.createElement("p");
  section.append(ration);
  const order = action("", () => {
    const pack = w.life?.supplement;
    if (pack) pack.enabled = !pack.enabled;
    else buySupplement(w);
    refresh();
  });
  let previous = "";
  const refresh = () => {
    const pack = w.life?.supplement;
    order.disabled = !pack && w.cash < packCost;
    order.textContent = pack
      ? (pack.enabled ? "暫停加餐" : "恢復加餐") + " · 剩 " + pack.left + " 份"
      : "高齡加餐 " + packSize + " 份 $" + packCost;
    ration.textContent = "全園高齡動物體力 ≤ 80 時，進食另補 20 體力。無需開啟自然壽命，用完不自動續購。" +
      (order.disabled ? " 經費不足。" : "");
    if (!active) return;
    const cases = w.animals.filter(
      (a) => w.life!.critical[a.id] !== undefined && !a.health,
    );
    trial.hidden = !cases.length;
    const key = cases.map((a) => a.id).join();
    if (previous !== key) {
      emergency.replaceChildren();
      for (const a of cases)
        emergency.append(
          action("緊急照護 · " + a.species + " #" + a.id, () => attend(a.id)),
        );
      previous = key;
    }
    const rows = w.animals
      .filter((a) => Number.isFinite(due(w, a)))
      .sort((a, b) => due(w, a) - due(w, b))
      .slice(0, 5);
    info.textContent = rows.length
      ? "優先關懷 · 1× 遊戲時間\n" +
        rows
          .map(
            (a) =>
              a.species +
              " #" +
              a.id +
              (w.life!.critical[a.id] !== undefined
                ? " · 病危"
                : " · 預估壽命") +
              " · " +
              (due(w, a) <= w.time
                ? "照護中"
                : Math.ceil((due(w, a) - w.time) / 10) + " 秒"),
          )
          .join("\n")
      : "尚無已知年齡或病危個體";
  };
  refresh();
  return refresh;
}
