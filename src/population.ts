import { catalog, type World, type Species } from "./world.ts";

export type Limits = Partial<Record<Species, number>>;

export function census(w: World, species: Species) {
  let live = 0,
    broods = 0;
  for (const a of w.animals) {
    if (a.species !== species) continue;
    live++;
    if (a.brood) broods++;
  }
  const transport = w.institute?.escort;
  const arriving = Number(
    (transport &&
      transport.job !== null &&
      w.institute?.current?.species === species) ||
      false,
  );
  return {
    live,
    broods,
    arriving,
    used: live + broods + arriving,
    limit: w.limits?.[species],
  };
}

export function room(w: World, species: Species, amount = 1) {
  const limit = w.limits?.[species];
  if (limit === undefined) return "";
  const { used } = census(w, species);
  return used + amount > limit
    ? species +
        "族群上限 " +
        limit +
        " 隻，含預留需 " +
        (used + amount) +
        " 隻。請至繁育與家譜調整"
    : "";
}

export function setLimit(w: World, species: Species, limit?: number) {
  if (!Object.hasOwn(catalog, species)) return "未知物種";
  if (limit === undefined) {
    if (w.limits) {
      delete w.limits[species];
      if (!Object.keys(w.limits).length) delete w.limits;
    }
    return "";
  }
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 225)
    return "請設定 1 至 225 隻";
  const { used } = census(w, species);
  if (limit < used) return "含繁育與護送預留，至少需 " + used + " 隻";
  (w.limits ??= {})[species] = limit;
  return "";
}

export function validLimits(w: World) {
  const limits = w.limits;
  if (limits === undefined) return true;
  if (
    !limits ||
    typeof limits !== "object" ||
    Array.isArray(limits) ||
    !Object.keys(limits).length
  )
    return false;
  return Object.entries(limits).every(
    ([s, n]) =>
      Object.hasOwn(catalog, s) &&
      Number.isSafeInteger(n) &&
      n >= 1 &&
      n <= 225 &&
      census(w, s as Species).used <= n,
  );
}
