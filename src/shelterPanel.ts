import {
  available,
  buildShelter,
  capacity,
  dismissShelter,
  escapePath,
  price,
  radiusOptions,
  relocateShelter,
  setRadius,
  sheltered,
  status,
  toggleShelter,
} from "./shelter.ts";
import { location } from "./plots.ts";
import { gate, route, type World } from "./world.ts";
import type { ridePanel } from "./ridePanel.ts";

export function shelterPanel(
  w: World,
  p: HTMLElement,
  action: Parameters<typeof ridePanel>[2],
  back: () => void,
  changed: (build: boolean) => void,
  focus: (tile: number) => void,
  pick: Parameters<typeof ridePanel>[6],
) {
  const box = p.parentElement!;
  let selected: number | undefined,
    update = () => {};
  function show(msg = "") {
    box.replaceChildren(p);
    box.scrollTop = 0;
    const h = w.shelters,
      n = selected,
      s = n === undefined ? undefined : h?.sites[n];
    const run = (err: string, build = false) => {
      if (!err) changed(build);
      show(err);
    };
    if (n !== undefined && s) {
      let scope: string[] = [],
        lastMap = "";
      function coverage() {
        const stamp = [
          w.watch?.incident?.outside,
          s?.open,
          w.hazards?.current?.cells.join(),
          w.drainage ? Math.floor(w.time / 10) : "",
        ].join("|");
        if (stamp !== lastMap) {
          lastMap = stamp;
          scope = w.land.flatMap((_, i) =>
            escapePath(w, i, n!) ? [location(i)] : [],
          );
        }
        return scope.join("、") || "無可用區域";
      }
      const out = route(w, n, false, (i) => i === gate)!.map(location);
      const toggle = action(s.open ? "停用並改道" : "恢復收容", () =>
        run(toggleShelter(w, n)),
      );
      action("查看避難處", () => focus(n));
      const controls = radiusOptions.map((radius) =>
        action(
          "半徑 " + radius + " 格",
          () => run(setRadius(w, n, radius)),
          s.radius === radius,
        ),
      );
      if (s.lot === undefined)
        controls.push(
          action("移至路旁空地", () => {
            pick("點 " + location(n) + " 旁一格同高空地", (q) => {
              if (confirm("保留原步道，將避難處免費移至 " + location(q) + "？"))
                run(relocateShelter(w, n, q), true);
            });
          }),
        );
      controls.push(
        action("拆除避難處 $10", () => {
          if (!confirm("移除避難處並保留原有步道？")) return;
          const e = dismissShelter(w, n);
          if (!e) selected = undefined;
          run(e, true);
        }),
      );
      action("返回分區", () => {
        selected = undefined;
        show();
      });
      update = () => {
        const e = w.watch?.incident,
          assigned = w.guests.filter((g) => g.refuge === n),
          arrived = assigned.filter((g) => sheltered(w, g)).length;
        const enroute = assigned.find((g) => g.path.length);
        const text = [
          msg,
          "避難處 " +
            location(n) +
            (s.lot === undefined ? "" : " → " + location(s.lot)) +
            " · " +
            (status(w, n) || "可用") +
            " · 到達 " +
            arrived +
            " / " +
            capacity +
            " · 在途 " +
            (assigned.length - arrived),
          enroute
            ? "遊客 #" +
              enroute.id +
              " · " +
              [enroute.p, ...enroute.path].map(location).join(" → ")
            : "返程 " + [location(n), ...out].join(" → "),
          "收容半徑 " + s.radius + " 格 · " + coverage(),
          e && e.stage !== "清場"
            ? "隔離後鎖定，修復後離園。"
            : "停用將立即引導改道。",
        ]
          .filter(Boolean)
          .join("\n");
        if (p.textContent !== text) p.textContent = text;
        toggle.disabled = !!e && e.stage !== "清場";
        for (const b of controls) b.disabled = !!e;
      };
    } else if (n !== undefined) {
      const err = available(w, n);
      p.textContent =
        msg ||
        err ||
        "步道 " +
          location(n) +
          " · 4 個避難席，預設步行半徑 5 格。可另選同高空地，或直接在步道上搭棚。";
      if (!err)
        action("另選路旁用地 $" + price, () => {
          pick("點 " + location(n) + " 旁一格同高空地", (q) => {
            if (
              confirm(
                "入口 " +
                  location(n) +
                  "，在 " +
                  location(q) +
                  " 搭設獨立避難處 $" +
                  price +
                  "？",
              )
            )
              run(buildShelter(w, n, 5, q), true);
          });
        });
      if (!err)
        action(
          "搭設 " + location(n) + " $" + price,
          () => run(buildShelter(w, n), true),
          true,
        );
      action("重新選址", () => {
        selected = undefined;
        show();
      });
      update = () => {};
    } else {
      const sites = Object.keys(h?.sites ?? {}).map(Number);
      const build = action("自選步道", () =>
        pick("點選連通入口的步道", (i) => {
          selected = i;
          show();
        }),
      );
      for (const i of sites)
        action("避難處 " + location(i), () => {
          selected = i;
          show();
        });
      update = () => {
        const e = w.watch?.incident;
        const text = [
          msg,
          "分區避難 · 每處 $" + price + "，可容納 4 人",
          "警報時依步行距離預留最近的避難席。避開積水與故障門，滿位時轉送其他區或入口。修門後沿路離園。",
          ...sites.map((i) => {
            const a = w.guests.filter((g) => g.refuge === i);
            return (
              location(i) +
              " · " +
              (status(w, i) || "可用") +
              " · " +
              h!.sites[i].radius +
              " 格 · 抵達 " +
              a.filter((g) => sheltered(w, g)).length +
              " · 預留 " +
              a.length +
              "/" +
              capacity
            );
          }),
          h
            ? (e && e.stage !== "返回" ? "本次" : "前次") +
              "改道 " +
              h.diverted +
              " 人次" +
              (!e || e.stage === "返回"
                ? " · 安全離所 " + h.sheltered + " 人"
                : "")
            : "",
        ]
          .filter(Boolean)
          .join("\n");
        if (p.textContent !== text) p.textContent = text;
        build.disabled = !!e;
      };
    }
    action("返回安全中心", back);
    update();
  }
  show();
  return () => update();
}
