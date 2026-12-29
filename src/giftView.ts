import { onShift } from "./shifts.ts";
import { TransformNode, type Mesh } from "@babylonjs/core";
import type { House } from "./workshop.ts";
import type { visitors } from "./visitor.ts";
import { serviceRules, type World } from "./world.ts";
import { issue } from "./gift.ts";
import { teaSide } from "./crowd.ts";

type Piece = (
  root: TransformNode,
  color: string,
  pos: number[],
  size: number[],
  kind?: string,
) => Mesh;
// Keep fixed stock samples in the same merged timber and paint batches as
// the pavilion. Only the uniformed vendor follows the live checkout.
export function giftDisplay(
  root: TransformNode,
  p: number,
  piece: Piece,
  visitor: ReturnType<typeof visitors>,
) {
  giftBooth(root, piece);
  return giftVendor(root, p, visitor);
}
export function giftBooth(root: TransformNode, piece: Piece, kit?: House) {
  const width = kit ? 0.84 : 1;
  function item(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    kind?: string,
  ) {
    const m = piece(
      root,
      c,
      [x * width, y, kit && z > 1 ? z - 0.14 : z],
      [w * width, h, d],
      kind,
    );
    m.name = "part";
    return m;
  }
  const oak = "694630",
    cedar = "966944",
    cream = "f4dda3",
    spruce = "314e47",
    red = "a25434";
  if (!kit) item(cedar, 0, 0.06, 0.66, 2.84, 0.12, 1.48);
  item(spruce, 0, 0.52, 0.23, 2.84, 0.94, 0.3);
  item(oak, 0, 1, 0.23, 2.93, 0.11, 0.53);
  item(cream, 0, 0.89, 0.065, 2.86, 0.04, 0.03);
  for (let j = -5; j <= 5; j++) {
    const x = j * 0.242;
    item(j % 2 === 0 ? oak : cedar, x, 0.46, 0.055, 0.196, 0.73, 0.04);
    if (kit) continue;
    item(
      j % 2 === 0 ? cream : red,
      x,
      2.19,
      -1.25,
      0.242,
      0.055,
      0.53,
    ).rotation.x = -0.32;
    item(j % 2 === 0 ? cream : red, x, 2.04, -1.49, 0.242, 0.17, 0.04);
  }
  for (const s of [-1, 1]) {
    if (!kit) item(oak, s * 1.34, 1.22, 1.29, 0.1, 2.4, 0.12);
    if (kit?.家具 !== "無") item(cedar, s * 1.11, 1.2, 1.25, 0.44, 2.12, 0.065);
    item(spruce, s * 1.08, 1.12, 0.35, 0.38, 0.09, 0.22);
    for (let j = 0; j < 4; j++) {
      item(
        [cream, spruce, red, cream][j],
        s * 1.08,
        1.17 + j * 0.036,
        0.35,
        0.31,
        0.03,
        0.19,
      );
    }
  }
  if (kit?.家具 === "無") return;
  for (const y of [0.78, 1.28, 1.78, 2.28])
    item(oak, 0, y, 1.25, 2.75, 0.06, 0.44);
  // Landscape postcards on a brass rail, each with a mountain, horizon and sun.
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.34;
    item(cream, x, 2.02, 1.19, 0.28, 0.33, 0.036);
    item(i % 2 === 0 ? spruce : "5a7d99", x, 2.04, 1.166, 0.23, 0.23, 0.02);
    item(cream, x + 0.055, 2.11, 1.15, 0.053, 0.053, 0.02, "round");
    item(cedar, x - 0.03, 1.995, 1.15, 0.13, 0.13, 0.01).rotation.z = 0.78;
    item("46775d", x, 1.958, 1.14, 0.23, 0.061, 0.01);
  }
  if (kit?.家具 === "風景架") return;
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.35;
    const coat = i % 2 === 0 ? red : cedar;
    item(coat, x, 1.425, 1.2, 0.22, 0.23, 0.18, "round");
    item(coat, x, 1.575, 1.17, 0.29, 0.21, 0.17, "round");
    item(cream, x, 1.529, 1.096, 0.16, 0.09, 0.064, "round");
    item(oak, x, 1.538, 1.065, 0.035, 0.031, 0.025, "round");
    for (const side of [-1, 1]) {
      item(
        coat,
        x + side * 0.087,
        1.66,
        1.166,
        0.088,
        0.088,
        0.058,
      ).rotation.z = 0.785;
      item(oak, x + side * 0.055, 1.59, 1.088, 0.025, 0.028, 0.025, "round");
      item(cream, x + side * 0.059, 1.349, 1.138, 0.064, 0.062, 0.073, "round");
    }
    item(i % 2 === 0 ? spruce : red, x, 0.976, 1.22, 0.279, 0.29, 0.226);
    item(cream, x, 1.086, 1.22, 0.282, 0.034, 0.23);
    item(cream, x, 0.98, 1.103, 0.03, 0.29, 0.013);
  }
}
export function giftVendor(
  root: TransformNode,
  p: number,
  visitor: ReturnType<typeof visitors>,
) {
  const seller = new TransformNode("gift seller", root.getScene());
  seller.parent = root;
  const pose = visitor(seller, -2, true);
  seller.rotation.y = Math.PI;
  return (w: World, visible: boolean, fraction: number) => {
    const c = w.land[p],
      s = c.gift!;
    const selling = s.open && onShift(w,"售貨員");
    seller.setEnabled(visible && selling);
    if (!visible || !selling) return;
    const serving = c.service && !issue(w, p);
    const phase = serving
      ? (c.service + fraction) / serviceRules.禮品店.ticks
      : 0;
    const hand = Math.sin(Math.PI * phase);
    seller.position.set(0.47 * teaSide(w, p), 0.12, 0.78 - 0.09 * hand);
    pose(0, false, false, 0, -hand, false);
  };
}
