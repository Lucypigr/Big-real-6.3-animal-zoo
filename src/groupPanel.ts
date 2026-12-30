import { x as gridX, z as gridZ } from "./board.ts";
import {isPrimate} from "./primates.ts";
import { prepare, relocate, kin } from "./relocate.ts";
import { describe } from "./journal.ts";
import { grant, status, setPolicy, policies } from "./alliance.ts";
import {
  train,
  training,
  install,
  equipment,
  studyTime,
  enqueueStudy,
  editStudyQueue,
  ready,
  launch,
  discovered,
  researchTree,
} from "./research.ts";
import { researchStatus } from "./researchPanel.ts";
import { establish, foundation, supplies, shipment } from "./institute.ts";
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
  pause: () => void,
  trends: () => void,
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
    (a.district ? " · " + (a.district.policy ?? "平衡") : "") +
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
      action("策略年鑑", trends);
      action("返回營運", back);
      return;
    }
    page(
      () =>
        summary(w) +
        "\n只有目前園區推進時間。離線及其他園區暫停，所有園區同檔保存。",
    );
    action("策略年鑑", trends);
    for (const peer of w.peers ?? []) action(title(peer), () => detail(peer));
    if (w.district) {
      action("本園經營政策", () => policy());
      action("保育履歷", () => history());
      action("遷園紀錄", departures);
    }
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
                (a.life?.records??[]).map(({animal:r,origin})=>"#"+r.id+" "+r.species+" · 紀念"+(origin?" · 初存園 "+origin.park+" #"+origin.id:"")+"\n").join("")+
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
                      (x.passport
                        ? " · 原園 " +
                          x.passport.park +
                          " #" +
                          x.passport.number +
                          " · 已遷 " +
                          x.passport.hop +
                          " 次"
                        : "") +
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
  function policy() {
    page(
      () =>
        summary(w) +
        "\n救護增援適用救援、檢疫、康復。考察增援適用發掘、考證、培育。選定類別的新委託各增 $15，工時縮短 25%，已接案不變。",
    );
    for (const name of policies)
      action(name, () => {
        notice = setPolicy(w, name) || "目前政策 · " + name;
        refresh();
      });
    action("返回園區清單", home);
  }
  function history() {
    page(() => {
      const parks = [w, ...w.peers!];
      const rows = parks.flatMap((from) =>
        (from.district?.pledges ?? []).map((c) => {
          const to = parks.find((p) => p.district?.id === c.to)!;
          return (
            c.species +
            " · " +
            title(from) +
            " → " +
            title(to) +
            "\n" +
            (c.finished !== undefined
              ? "交接完成 · 各得 1 點 · 耗時 " +
                (c.finished - c.accepted) / 10 +
                " 秒"
              : "接收園 · " + to.institute?.current?.phase)
          );
        }),
      );
      return [
        "聯合保育 · " + rows.length + " 案",
        ...rows,
        "先在本園研究站完成檢疫，再選擇合作園委託保育。接收園再檢疫後放歸或轉送保護區。",
      ].join("\n");
    });
    action("返回園區清單", home);
  }
  function support(to: World) {
    page(() => {
      const g = w.district!.grant;
      return (
        summary(w) +
        "\n援助 " +
        title(to) +
        " · $" +
        to.cash +
        "\n每 60 秒日結，對方現金低於 $500 才撥 $500。若未清償借款或撥後不足自留額就略過。只能指定一園。" +
        (g && g.to === to.district?.id
          ? "\n自留 $" +
            g.floor +
            " · 本次設定已撥 $" +
            g.paid +
            " · " +
            status(w, to)
          : g
            ? "\n已指定其他園，選擇自留額後改派。"
            : "")
      );
    });
    for (const floor of [500, 1500] as const)
      action("自留 $" + floor, () => {
        notice = grant(w, to, floor) || "已啟用自動撥款";
        refresh();
      });
    action("停止自動撥款", () => {
      delete w.district!.grant;
      notice = "已關閉";
      refresh();
    });
    action("返回分園資料", () => {
      notice = "";
      detail(to);
    });
  }
  function cooperate(to: World) {
    const source = to.district!.id;
    const active = w.research?.current;
    const published =
      to.research?.completed.filter((r) => r.source === undefined) ?? [];
    page(() => {
      const s = w.institute;
      return [
        "成果協作 · " + title(to) + " → " + title(w),
        s
          ? "本地 $" +
            w.cash +
            " · 耗材 " +
            s.materials +
            " · 保育點 " +
            s.points +
            researchStatus(w)
          : "請先設置本地研究站",
        "採用對方自研紀錄可免取樣，工時減半。仍需本地專長、先修及兩份耗材。完成後在本園生效。",
        "合作候補不預扣。只在目前園區派案，可在研究樹調整順序、暫停或取消。",
        ...(!published.length
          ? ["來源園尚無自研成果"]
          : published.map(({ topic: t }) => {
              const d = researchTree[t];
              return (
                d.title +
                (w.research?.queueSources?.[t]===source ? "（已候補）" : "") +
                " · " +
                (discovered(w, t)
                  ? "已應用"
                  : active?.topic === t
                    ? "進行中"
                    : (ready(w, t, source) || "可立案") +
                      " · " +
                      studyTime(w, t) / 20 +
                      " 秒" +
                      (d.points ? " · " + d.points + " 點" : ""))
              );
            })),
      ].join("\n");
    });
    const apply = (reason: string) => {
      notice = reason || "已完成設定";
      cooperate(to);
    };
    if (!w.institute)
      action("設置研究站 $" + foundation, () => apply(establish(w)));
    else if (!w.research)
      action("加裝分析室 $" + equipment, () => apply(install(w)));
    else {
      const needed = new Set(
        published.map(({ topic: t }) => researchTree[t].role),
      );
      for (const role of needed)
        if (!w.research.roles.includes(role))
          action("培訓" + role + " $" + training, () => apply(train(w, role)));
      for (const { topic: t } of published) {
        if (active?.topic === t || discovered(w, t)) continue;
        const d = researchTree[t];
        if (w.research.queue?.includes(t)) {
          if (w.research.queueSources?.[t]!==source) continue;
          action("取消合作候補 · "+d.title,()=>apply(editStudyQueue(w,t)||"已取消，未扣款"));
        } else {
          action("候補引進"+d.title+" $"+d.fund,()=>
            apply(enqueueStudy(w,t,source)||"已加入合作候補，立案才扣款"));
        }
        if (active) continue;
        action("引進" + d.title + " $" + d.fund, () =>
          apply(
            launch(w, t, source) || "已立案 · 可在園區研究樹暫停與查看進度",
          ),
        );
      }
      if (w.institute.materials <= 10)
        action("補充 5 份 $" + shipment, () => apply(supplies(w)));
    }
    action("返回分園資料", () => {
      notice = "";
      detail(to);
    });
    const update = refresh;
    refresh = () => {
      if (w.research?.current === active) return update();
      notice = active ? researchTree[active.topic].title + " · 已在本園生效"
        : "候補已立案，可至研究樹查看進度";
      cooperate(to);
    };
  }
  function joint(to: World) {
    page(
      () =>
        summary(w) +
        "\n接收方 · " +
        summary(to) +
        "\n本園支付 $130，接收園另付檢疫費。再檢疫後只能放歸或轉交保護區，兩園各分得 1 點。本園每個物種只能委託一次。",
    );
    action("確認聯合保育 $130", () => {
      notice = remit(w, to, "聯合保育") || "轉運完成，請切換至接收園再檢疫";
      detail(to);
    });
    action("取消", () => {
      notice = "";
      detail(to);
    });
  }
  function migration(to: World) {
    pause();
    notice = "";
    page(
      () =>
        title(w) +
        " → " +
        title(to) +
        " · 已暫停\n選擇個體。父母、子代及共同血親會一起移動。先試算現有棲地，確認後才會扣款並切園巡診。\n運輸 $100 加每隻 $40，接收園另付全區休養費。已故親屬的紀錄一同轉存，免運費、不占名額。",
    );
    const seen = new Set<number>();
    for (const a of w.animals) {
      if (seen.has(a.id)) continue;
      const members = kin(w, a.id);
      members.forEach((b) => seen.add(b.id));
      action(a.species + " #" + a.id + " · " + members.length + " 隻", () =>
        preview(to, a.id, false),
      );
    }
    if (!w.animals.length) action("園內尚無動物", () => detail(to));
    action("返回分園資料", () => detail(to));
  }
  function preview(to: World, id: number, build: boolean) {
    pause();
    notice = "";
    const snapshot = JSON.stringify(w);
    const result = (build ? prepare : relocate)(w, to.district!.id, id);
    const group = kin(w, id);
    const names = group
      .map(
        (a, i) =>
          a.species +
          " " +
          sex(a) +
          " #" +
          a.id +
          (result.numbers ? " → #" + result.numbers[i] : ""),
      )
      .join("、");
    const cost = (result.setup ?? 0) + (result.care ?? 0);
    page(
      () =>
        title(to) +
        " · 遷園預覽\n" +
        names +
        (result.memorialCount?"\n隨行紀念 "+result.memorialCount+" 筆 · 免運費":"") +
        "\n" +
        (result.error ||
          "來源 $" +
            result.fare +
            " · 接收 $" +
            cost +
            "（休養 $" +
            result.care +
            "）\n" +
            (build
              ? "加設入口前 7×6 圍場，含兩座食臺、泳池、工作門、觀景臺及缺少的獸醫。" + (group.some(a=>isPrimate(a.species)) ? "已含攀爬架 $120。" : "")
              : "使用既有棲地。") +
            "安置座標 " +
            result
              .positions!.map(
                (p) => 1 + gridX(p) + "・" + (1 + gridZ(p)),
              )
              .join("、") +
            "。原有同區動物也須參與檢疫。到站後請按繼續，在獸醫巡診確認結案。"),
    );
    if (result.world)
      action("確認遷園並切換", () => {
        if (JSON.stringify(w) !== snapshot) {
          notice = "園況已變動，請返回重新試算";
          refresh();
          return;
        }
        change(result.world!);
      });
    if (!build) action("試算新建接收區", () => preview(to, id, true));
    action("返回遷園名單", () => migration(to));
    action("取消", () => detail(to));
  }
  function departures() {
    notice = "";
    page(
      () =>
        [w, ...(w.peers ?? [])]
          .flatMap((park) =>
            (park.district?.departures ?? []).map(
              (r) =>
                title(park) +
                " · " +
                r.at / 10 +
                " 秒\n" +
                (r.memorial?"紀念轉存 · ":"")+r.species +
                " #" +
                r.id +
                " → 園 " +
                r.to +
                " #" +
                r.next +
                (r.parents
                  ? " · 母 #" + r.parents.dam + " 父 #" + r.parents.sire
                  : "") +
                "\n" +
                (r.journal ?? [])
                  .map((e) => e.at / 10 + " 秒 " + describe(e))
                  .join("、"),
            ),
          )
          .join("\n\n") || "尚無遷園紀錄",
    );
    action("返回園區清單", home);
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
    action("園內動物遷園", () => migration(to));
    action("成果協作", () => {
      notice = "";
      cooperate(to);
    });
    action("資金互助", () => {
      notice = "";
      support(to);
    });
    action("聯合保育", () => {
      notice = "";
      joint(to);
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
