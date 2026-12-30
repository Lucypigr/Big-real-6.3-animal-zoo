import { edit, near, x, z, type Tool, type World } from "./world.ts";
import { naturalTree } from "./woodland.ts";
import { location } from "./plots.ts";
export function plotCheck(w: World, p: number, t: Tool) {
  const next = structuredClone(w),
    error = edit(next, p, t);
  const c = w.land[p];
  const clearing =
    !error &&
    ((!!naturalTree(w, p) && !naturalTree(next, p)) ||
      (c.type === "林木" && next.land[p].type !== "林木"));
  return { error, clearing };
}
export function bearing(w: World, p: number, t: Tool) {
  if (t !== "圍欄" && t !== "工作門") return "";
  const edge = near(p, w).filter((i) =>
    ["圍欄", "工作門"].includes(w.land[i].type),
  );
  return edge.some((i) => z(i) === z(p)) || !edge.some((i) => x(i) === x(p))
    ? "東西向"
    : "南北向";
}
export function describeSite(w: World, p: number, t: Tool) {
  const { error, clearing } = plotCheck(w, p, t);
  const label = location(p) + " · " + w.land[p].type + " · 高 " + w.land[p].h;
  return {
    error,
    clearing,
    text:
      label +
      "\n" +
      (error ||
        t +
          " " +
          bearing(w, p, t) +
          "占 1 格" +
          (clearing ? " · 將清除 1 棵樹" : "") +
          " · 再點確認"),
  };
}
