import { N, x, z, gate, route, type World } from "./world.ts";
// The checklist inspects public connectivity, including slope and movement
// restrictions. It never reserves space, starts service or changes world.seed.
export function guide(w: World) {
  const service = (type: "觀景臺" | "茶屋") =>
    !!route(w, gate, false, (p) => w.land[p].type === type);
  const deck = service("觀景臺"),
    tea = service("茶屋");
  const steps: [boolean, string][] = [
    [deck, "建造 → 從南側入口鋪步道，接上觀景臺。"],
    [tea, "在連通入口的路旁蓋茶屋。"],
    [
      w.animals.length > 0 &&
        w.land.some((l) => l.type === "圍欄") &&
        w.animals.every(
          (a) =>
            !route(
              w,
              a.p,
              true,
              (p) =>
                x(p) === 0 || x(p) === N - 1 || z(p) === 0 || z(p) === N - 1,
            ),
        ),
      "圍好棲地。引進後檢查動物能否走到地圖邊界。",
    ],
    [w.land.some((l) => l.type === "池塘"), "地景 → 棲地內挖池塘。"],
    [
      w.land.some((l) => l.type === "食臺" && l.stock > 0),
      "照護 → 設食臺，缺糧時點補料。",
    ],
    [w.animals.length > 0, "照護 → 在觀景臺前三格內引進灣鱷。"],
    [w.open, "營運 → 開園，記得讓時間繼續。"],
    [w.views > 0, "等遊客看見動物。移開視線上的樹木。"],
    [w.sales > 0, "等遊客買茶。確認茶屋還有庫存。"],
  ];
  return steps;
}
