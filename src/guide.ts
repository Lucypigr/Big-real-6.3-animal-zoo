import { width as sideOf } from "./board.ts";
import { care } from "./care.ts";
import {
  catalog,
  pondAccess,
  N,
  x,
  z,
  gate,
  route,
  type World,
} from "./world.ts";
// The checklist inspects public connectivity, including slope and movement
// restrictions. It never reserves space, starts service or changes world.seed.
export function guide(w: World) {
  const service = (type: "觀景臺" | "茶屋") =>
    !!route(w, gate, false, (p) => w.land[p].type === type);
  const deck = service("觀景臺"),
    tea = service("茶屋");
  const fish = w.animals.filter((a) => catalog[a.species].domain === "水生");
  const ponds = fish.map((a) => pondAccess(w, a.p));
  const needs = w.animals.map((a) => ({
    name: a.species + " " + a.id,
    ...care(w, a),
  }));
  const dry = needs.find((a) => !a.water);
  const hungry = needs.find((a) => !a.stock);
  const steps: [boolean, string][] = [
    [deck, "建造 → 道路與圍欄，從入口鋪步道，接上觀景臺。"],
    [tea, "在連通入口的路旁蓋茶屋。"],
    [
      w.animals.length > 0 &&
        w.land.some((l) => l.type === "圍欄" || l.type === "工作門") &&
        w.animals.every(
          (a) =>
            !route(
              w,
              a.p,
              true,
              (p) =>
                x(p) === 0 || x(p) === sideOf(w) - 1 || z(p) === 0 || z(p) === sideOf(w) - 1,
            ),
        ),
      "圍好棲地。引進後檢查動物能否走到地圖邊界。",
    ],
    [
      !dry && w.land.some((l) => l.type === "池塘"),
      dry
        ? dry.name + " 無法飲水，請接通池岸並檢查高差。"
        : "建造 → 地景 → 棲地內挖池塘。",
    ],
    [
      !hungry &&
        w.land.some((l) => l.type === "食臺" && l.stock > 0) &&
        ponds.every((p) => p.stations.size > 0),
      hungry
        ? hungry.name +
          (hungry.cutOff
            ? " 無法在單列水道超車。動物 → 福利巡查 → 建議選址。"
            : hungry.tray === undefined
              ? " 無可達食臺，請檢查路徑與池岸高差。"
              : " 食臺已空，請補料。")
        : fish.length
          ? "動物 → 餵食與治療 → 各池岸邊放同高食臺，缺糧請補料。"
          : "動物 → 餵食與治療 → 設食臺，缺糧時點補料。",
    ],
    [w.animals.length > 0, "動物 → 引進動物，在觀景臺前三格內引進動物。"],
    [w.open, "營運 → 開園，記得讓時間繼續。"],
    [w.views > 0, "等遊客看見動物。移開視線上的樹木。"],
    [w.sales > 0, "等遊客買茶。確認茶屋還有庫存。"],
  ];
  if (ponds.some((p) => p.count >= 3 && p.stations.size < 2))
    steps[4][1] += " 多尾魚可能搶食，建議兩岸分散投餌。";
  return steps;
}
