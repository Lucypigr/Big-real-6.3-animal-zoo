import { width as sideOf, tileAt } from "./board.ts";
import { vetAccessPath } from "./vet.ts";
import { deliveryPath, gate, links, N, x, z, type World } from "./world.ts";
import { crewRoute } from "./staffRoad.ts";
export const crews = ["補給員", "維護員", "清潔員", "維護乙", "獸醫"] as const;
export type Crew = (typeof crews)[number];
export type Area = [number, number];
export type Workzones = Partial<Record<Crew, Area[]>>;
export function rectangle(a: number, b: number): Area {
  return [
    tileAt(Math.min(x(a),x(b)),Math.min(z(a),z(b))),
    tileAt(Math.max(x(a),x(b)),Math.max(z(a),z(b))),
  ];
}
export const within = (areas: Area[] | undefined, p: number) =>
  !areas?.length ||
  areas.some(
    ([a, b]) => x(a) <= x(p) && x(p) <= x(b) && z(a) <= z(p) && z(p) <= z(b),
  );
export function effectiveCrew(w: World, r: Crew): Crew {
  return r === "維護乙" && w.personnel?.partnerZone === undefined
    ? "維護員"
    : r;
}
export function district(w: World, r: Crew) {
  if (r === "獸醫") return w.vet?.zone;
  if (r === "維護乙") return w.personnel?.partnerZone ?? w.personnel?.zone;
  if (r === "維護員") return w.personnel?.zone;
}
export function assigned(w: World, r: Crew, p: number) {
  r = effectiveCrew(w, r);
  const a = w.workzones?.[r];
  if (a) return within(a, p);
  const zone = district(w, r);
  if (!zone) return true;
  return zone === "全園" || (zone === "西區" ? x(p) < 7 : x(p) >= (r==="獸醫"?8:7));
}
export function regions(w: World, r: Crew): Area[] {
  r = effectiveCrew(w, r);
  const a = w.workzones?.[r];
  if (a) return structuredClone(a);
  if (district(w, r) === "西區") return [[0, tileAt(6,sideOf(w)-1)]];
  if (district(w, r) === "東區") return [[r==="獸醫"?8:7, w.land.length-1]];
  return [];
}
export function hired(w: World, r: Crew) {
  if (r === "獸醫") return !!w.vet;
  if (r === "維護乙") return !!w.personnel?.partner;
  return r === "補給員"
    ? w.staff
    : r === "維護員"
      ? !!w.personnel
      : !!w.cleaning?.staff;
}
const valid = (areas: Area[],w:World) =>
  Array.isArray(areas) &&
  areas.length <= 4 &&
  areas.every(
    (a, i) =>
      Array.isArray(a) &&
      a.length === 2 &&
      a.every((p) => Number.isSafeInteger(p) && p >= 0 && p < w.land.length) &&
      x(a[0]) <= x(a[1]) &&
      z(a[0]) <= z(a[1]) &&
      !areas.slice(0, i).some((q) => q[0] === a[0] && q[1] === a[1]),
  );
export function validWorkzones(w: World) {
  const v = w.workzones;
  if (v === undefined) return true;
  if (!v || Array.isArray(v) || typeof v !== "object" || !Object.keys(v).length)
    return false;
  return Object.keys(v).every((key) => {
    const r = key as Crew,
      a = v[r];
    return (
      crews.includes(r) &&
      !!a?.length &&
      valid(a,w) &&
      (r === "補給員" || hired(w, r)) &&
      (r !== "獸醫" || w.vet?.zone === "全園") &&
      (r !== "維護員" || w.personnel?.zone === "全園") &&
      (r !== "維護乙" || w.personnel?.partnerZone === "全園")
    );
  });
}
export function targets(w: World, r: Crew) {
  if (r === "獸醫") return w.animals.map(a=>({p:a.p,reachable:!!vetAccessPath(w,gate,a)}));
  if (r === "維護乙") r = "維護員";
  return w.land.flatMap((c, p) => {
    if (
      !(r === "維護員" && w.personnel?.fences?.[p] !== undefined) &&
      c.type !== "茶屋" &&
      c.type !== "禮品店" &&
      !(c.type === "驛站" && (r !== "清潔員" || w.amenities?.sites[p])) &&
      !(c.type === "食臺" && r === "補給員")
    )
      return [];
    const edges = links(w, p);
    const access =
      r === "補給員"
        ? deliveryPath(w, gate, p)
        : crewRoute(w, gate, (q) =>
            r === "維護員" ? edges.includes(q) : q === p,
          );
    return [{ p, reachable: !!access }];
  });
}
export function resetWorkzone(w: World, r: Crew) {
  if (w.workzones) {
    delete w.workzones[r];
    if (!Object.keys(w.workzones).length) delete w.workzones;
  }
  if (r === "獸醫" && w.vet) w.vet.zone="全園";
  if (r === "維護員" && w.personnel) w.personnel.zone = "全園";
  if (r === "維護乙" && w.personnel?.partner) w.personnel.partnerZone = "全園";
}
export function shareDistrict(w: World) {
  if (!w.personnel?.partner) return;
  resetWorkzone(w, "維護乙");
  delete w.personnel.partnerZone;
}
export function assign(w: World, r: Crew, areas: Area[]) {
  if (!crews.includes(r) || !hired(w, r)) return "請先聘請" + r;
  if (!valid(areas,w)) return "請選一至四個不同範圍";
  if (!areas.length) {
    resetWorkzone(w, r);
    return "";
  }
  const sites = targets(w, r).filter((t) => within(areas, t.p));
  if (!sites.length && r==="獸醫") return "區內未有動物，請先選擇有動物的棲地";
  if (!sites.length) return "區內沒有適用站點，請重新選區";
  if (!sites.some((t) => t.reachable))
    return r==="獸醫" ? "區內動物均無法接近，請檢查工作門與岸線" : "區內站點均無法抵達，請先接通道路";
  if (r === "獸醫") w.vet!.zone="全園";
  if (r === "維護員") w.personnel!.zone = "全園";
  if (r === "維護乙") w.personnel!.partnerZone = "全園";
  (w.workzones ??= {})[r] = structuredClone(areas);
  return "";
}
