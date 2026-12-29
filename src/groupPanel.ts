import { regions } from "./expedition.ts";
import { title, found, visit, remit } from "./federation.ts";
import { sex, vigor } from "./family.ts";
import type { World } from "./world.ts";
export function groupPanel(
  w: World,
  p: HTMLElement,
  action: (name: string, run: () => void) => HTMLButtonElement,
  back: () => void,
  change: (park: World) => void,
) {
  const section = p.parentElement!;
  let notice = "",
    refresh = () => {};
  function page(info: () => string) {
    section.replaceChildren(p);
    section.scrollTop = 0;
    refresh = () => {
      const next = (notice ? notice + "\n" : "") + info();
      if (p.textContent !== next) p.textContent = next;
    };
    refresh();
  }
  const summary = (a: World) =>
    title(a) +
    "　$" +
    a.cash +
    "\n" +
    a.animals.length +
    " 隻 · " +
    (a.institute
      ? a.institute.points +
        " 保育點 · " +
        (a.institute.current?.phase ?? "研究站空置")
      : "未設研究站");
  function home() {
    notice = "";
    if (w.expedition) {
      page(
        () => "生涯、挑戰與沙盒均獨立記帳。請到存檔開啟一般園區，再成立分園。",
      );
      action("返回營運", back);
      return;
    }
    page(
      () =>
        summary(w) +
        "\n只有目前園區推進時間。離線及其他園區暫停，所有園區同檔保存。",
    );
    for (const peer of w.peers ?? []) action(title(peer), () => detail(peer));
    if ((w.peers?.length ?? 0) < 3)
      action("開設分園", () => {
        page(
          () =>
            "選擇分園地形 · 現金 $" +
            w.cash +
            "\n開辦費 $1,200，分園另有 $6,000 起始金。同檔最多四園。",
        );
        regions.forEach((r, i) => {
          if (![w, ...(w.peers ?? [])].some((a) => a.district?.region === i))
            action(r, () => {
              const error = found(w, i);
              if (error) {
                notice = error;
                refresh();
                return;
              }
              notice = "分園已成立";
              detail(w.peers!.at(-1)!);
            });
        });
        action("取消開辦", home);
      });
    action("聯合譜系", () => {
      page(
        () =>
          [w, ...(w.peers ?? [])]
            .map((a) => {
              const records = a.institute?.cases
                .filter((r) => r.admitted || r.restored)
                .map((r) => r.species)
                .join("、");
              return (
                title(a) +
                "\n共享研究 · " +
                (records || "無") +
                "\n" +
                (a.animals
                  .map(
                    (x) =>
                      "#" +
                      x.id +
                      " " +
                      x.species +
                      " " +
                      sex(x) +
                      " · 活力 " +
                      vigor(x) +
                      (x.parents
                        ? " 母#" + x.parents.dam + " 父#" + x.parents.sire
                        : ""),
                  )
                  .join("\n") || "尚未引進")
              );
            })
            .join("\n\n") +
          "\n編號以各園為準。其他園已安置或保育的物種，救援及考證時間縮短約四分之一。",
      );
      action("返回園區清單", home);
    });
    action("返回營運", back);
  }
  function detail(to: World) {
    page(
      () =>
        summary(w) +
        "\n↓\n" +
        summary(to) +
        "\n可轉運已通過檢疫、尚未安置的個體。接收站須重新檢疫。",
    );
    action("切換至" + title(to), () => {
      const next = visit(w, to.district!.id);
      if (next) change(next);
    });
    for (const [k, name] of [
      ["資金", "撥款 $500"],
      ["保育點", "分享 1 保育點"],
      ["轉運", "檢疫轉運 $100"],
    ] as const)
      action(name, () => {
        notice = remit(w, to, k) || "已完成 · " + name;
        refresh();
      });
    action("返回園區清單", home);
  }
  home();
  return () => refresh();
}
