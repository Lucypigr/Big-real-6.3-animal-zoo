import { z as sameRow } from "./board.ts";
import { Mesh } from "@babylonjs/core";
import type { World } from "./world.ts";
import type { Sluice } from "./sluice.ts";
import { ease } from "./motion.ts";
type Box = (
  color: string,
  x: number,
  y: number,
  z: number,
  u: number,
  v: number,
  d: number,
) => Mesh;
export function sluiceDisplay(l: Sluice, box: Box, dynamic: boolean) {
  const across = sameRow(l.door)===sameRow(l.inside);
  const pieces: Mesh[] = [];
  const part = (
    color: string,
    x: number,
    y: number,
    z: number,
    u: number,
    v: number,
    d: number,
  ) => {
    const m = across
      ? box(color, z, y, x, d, v, u)
      : box(color, x, y, z, u, v, d);
    pieces.push(m);
    return m;
  };
  const rails: Mesh[] = [];
  for (const side of [-1, 1]) {
    const x = 1.22 * side;
    part("647873", x, -0.47, 0, 0.53, 1.71, 2.94);
    part("ccd2bd", x, 0.37, 0, 0.58, 0.13, 2.99);
    part("205555", x, 1.34, 0, 0.28, 2.05, 0.31);
    part("427473", x, 1.42, 0.01, 0.12, 1.64, 0.36);
    for (const h of [0.59, 1.97]) part("d5a45a", x, h, 0, 0.31, 0.12, 0.34);
    for (const z of [-1.21, 1.21]) {
      part("335452", x, 0.69, z, 0.092, 0.61, 0.092);
      part("dbbd7d", x, 1, z, 0.115, 0.09, 0.115);
    }
    part("6d5640", x, 0.93, 0, 0.074, 0.076, 2.5);
    for (let i = 0; i < 8; i++)
      part(
        i % 2 ? "e5dfc8" : "d6753e",
        side * 1.02,
        0.49 + i * 0.141,
        0,
        0.076,
        0.14,
        0.145,
      );
  }
  part("224e50", 0, 2.32, 0, 2.9, 0.27, 0.55);
  part("dba556", 0, 2.47, 0, 2.98, 0.052, 0.58);
  part("386864", 0, 2.63, 0, 0.65, 0.27, 0.39);
  for (const x of [-0.7, 0.7]) part("718783", x, 1.6, 0, 0.042, 1.6, 0.044);
  for (let i = -6; i <= 6; i++)
    rails.push(part("366252", i * 0.148, -0.21, 0, 0.043, 2.15, 0.09));
  for (const y of [-1.25, -0.48, 0.27, 0.82])
    rails.push(part(y > 0.2 ? "deb06e" : "224e50", 0, y, 0, 1.95, 0.092, 0.12));
  for (let i = -3; i <= 3; i++)
    rails.push(
      part(i % 2 ? "ef973c" : "fff0c2", i * 0.253, 0.68, 0, 0.25, 0.137, 0.13),
    );
  const parent = rails[0].parent!.parent;
  const rack = Mesh.MergeMeshes(rails, true, true, undefined, false, true)!;
  rack.name = "sluice screen";
  rack.parent = parent;
  rack.isPickable = false;
  if (dynamic) rack.renderingGroupId = 1;
  const frame = Mesh.MergeMeshes(
    pieces.filter((m) => !rails.includes(m)),
    true,
    true,
    undefined,
    false,
    true,
  )!;
  frame.name = "sluice frame";
  frame.parent = parent;
  frame.isPickable = false;
  if (dynamic) frame.renderingGroupId = 1;
  return (w: World, tracking: boolean) => {
    frame.visibility = rack.visibility = tracking ? 0.1 : 1;
    const e = w.watch?.incident;
    if (e?.door !== l.door) {
      rack.position.y = 0;
      return;
    }
    const phase =
      e.stage === "清場"
        ? ease((w.time - e.since) / 12)
        : e.stage === "檢修"
          ? 1 - ease(e.work / 16)
          : e.stage === "返回"
            ? 0
            : 1;
    rack.position.y = phase * 1.31;
  };
}
