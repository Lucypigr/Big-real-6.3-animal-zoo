import {
  beginLog,
  causes,
  investigate,
  retrofit,
  suspension,
  upgrades,
  type Cause,
} from "./incidents.ts";
import type { World } from "./world.ts";
type Action = (
  label: string,
  run: () => void,
  active?: boolean,
) => HTMLButtonElement;
export function incidentsPanel(
  w: World,
  p: HTMLElement,
  action: Action,
  go: (next: string) => void,
  invalidate: () => void,
) {
  const section = p.parentElement!;
  let offset = 0,
    selected: Cause | undefined,
    message = "",
    key = "";
  function change(op: () => void) {
    message = "";
    key = "";
    op();
    refresh();
  }
  function pay(op: () => string) {
    change(() => {
      message = op();
      if (!message) invalidate();
    });
  }
  function refresh() {
    const d = w.incidents,
      log = d?.history ?? [],
      rows: string[] = [];
    const row = selected
      ? d?.studies[selected]?.row
      : log[log.length - 1 - offset];
    const busy = d && causes.find((k) => d.studies[k] && !d.studies[k]!.done);
    const study = row && d?.studies[row.kind];
    if (!d) {
      rows.push(
        "開啟後會收錄現存的最近一份救援報告和氣象結案，往後保留最新 12 案。",
        "演練也可研究。每類風險委託一次，完成後可選擇永久改善措施。",
      );
    } else if (!row) {
      rows.push(
        "尚無結案。可在安全中心啟動封園演練，或至園區氣象進行風暴演練。",
      );
    } else {
      rows.push(
        (selected
          ? "研究依據"
          : "由新至舊 " + (offset + 1) + " / " + log.length) +
          " · 第 " +
          (Math.floor(row.at / 600) + 1) +
          " 天 " +
          (row.at % 600) / 10 +
          " 秒結案",
        row.kind +
          (row.drill ? "演練" : "事故") +
          " · " +
          (row.kind === "門閂"
            ? "動物 #" +
              row.animal +
              " · 疏散 " +
              row.people +
              " 人\n救援至返站 " +
              row.duration / 10 +
              " 秒 · 支出 $" +
              row.cost
            : "不適 " +
              row.people +
              " 人 · " +
              (row.protected ? "已部署防護" : "未部署防護") +
              (row.disrupted ? " · 電網跳脫" : "")),
      );
      const [name, , effect] = upgrades[row.kind];
      if (study?.done) {
        rows.push(
          (study.installed ? "已改善" : "研究完成") + " · " + name,
          effect,
        );
      } else if (!study)
        rows.push("可委託調查 " + name + "，需 10 秒。每類一次，演練也適用。");
    }
    if (busy)
      rows.push(
        busy +
          "調查 " +
          d!.studies[busy]!.work +
          "% · " +
          (suspension(w) || "進行中"),
      );
    if (message) rows.push(message);
    const text = rows.join("\n");
    if (p.textContent !== text) p.textContent = text;
    const mode = [
      !!d,
      selected,
      offset,
      log.length,
      row?.kind,
      row?.at,
      busy,
      study?.done,
      study?.installed,
    ].join();
    if (key === mode) return;
    key = mode;
    section.replaceChildren(p);
    section.scrollTop = 0;
    if (!d) action("啟用事故簿", () => pay(() => beginLog(w)), true);
    if (row) {
      const k = row.kind;
      if (!study && !busy)
        action(
          "調查" + k + " $60",
          () => pay(() => investigate(w, k, row.at)),
          true,
        );
      if (study?.done && !study.installed)
        action(
          upgrades[k][0] + " $" + upgrades[k][1],
          () => pay(() => retrofit(w, k)),
          true,
        );
      if (selected || offset)
        action("最新案件", () =>
          change(() => {
            selected = undefined;
            offset = 0;
          }),
        );
      if (!selected && offset + 1 < log.length)
        action("較早案件", () => change(() => offset++));
      if (!selected && offset > 1)
        action("較新案件", () => change(() => offset--));
      for (const k of causes)
        if (k !== selected && d?.studies[k])
          action(k + "研究", () => change(() => (selected = k)));
    }
    action("安全中心", () => go("安全中心"));
    action("園區氣象", () => go("氣象"));
    action("返回營運", () => go("營運"));
  }
  refresh();
  return refresh;
}
