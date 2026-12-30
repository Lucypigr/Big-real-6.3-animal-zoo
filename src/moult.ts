import { isCervid } from "./equids.ts";
import { sex } from "./family.ts";
import { growth } from "./growth.ts";
import type { World } from "./world.ts";
type Animal = World["animals"][number];
const year = 7200;
const ease = (value: number) => {
  const u = Math.min(1, Math.max(0, value));
  return u * u * (3 - 2 * u);
};

// A compressed northern calendar. Phase is stable across reloads and transfers.
// Chital do not shed synchronously. No simulation RNG or saved timer is needed.
export function moult(a: Animal, time: number) {
  const s = a.species;
  if (!isCervid(s) && s !== "北極狐") return;
  const identity = a.passport?.number ?? a.id;
  const offset = (Math.imul(identity, 2654435761) >>> 0) / 4294967296;
  const t = time % year;
  const summer = ease((t - 300) / 1500) * ease((5700 - t) / 1800);
  // The arctic fox asset is the winter coat. Temperate deer start in summer.
  const band =
    s === "印度花鹿"
      ? 0
      : Math.round(8 * (s === "北極狐" ? summer : 1 - summer));
  const cast =
    s === "印度花鹿"
      ? offset * year
      : (s === "白尾鹿" ? 6090 : 120) + offset * 420;
  const since = (t + year - cast) % year;
  const antler = s === "北極狐" ? 1 : ease((since - 300) / 2250);
  return { band, antler };
}
export function moultText(w: World, a: Animal) {
  const cycle = w.climate && moult(a, w.time);
  if (!cycle) return "";
  const summer = a.species === "北極狐" ? cycle.band : 8 - cycle.band;
  const coat =
    a.species === "印度花鹿"
      ? "常年斑列"
      : summer === 0
        ? "冬毛"
        : summer === 8
          ? "夏毛"
          : "換毛中";
  if (a.species === "北極狐" || sex(a) === "雌") return " · " + coat;
  const maturity = 1 - growth(a, w.time).young * 2.4;
  const size = maturity * cycle.antler;
  return (
    " · " +
    coat +
    " · " +
    (maturity <= 0
      ? "幼鹿未長角"
      : cycle.antler === 0
        ? "落角期"
        : size >= 1
          ? "硬角期"
          : "長角 " + Math.floor(size * 100) + "%")
  );
}
