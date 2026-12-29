import { lodge } from "./lodge.ts";
import { giftBooth } from "./giftView.ts";
import type { Mesh, StandardMaterial, TransformNode } from "@babylonjs/core";
import type { House } from "./workshop.ts";

type Factory = (
  parent: TransformNode,
  code: string,
  xyz: number[],
  size: number[],
  shape?: string,
) => Mesh;
const cedar = "694630",
  oak = "966944",
  edge = "d9ad61",
  shadow = "314e47",
  linen = "b6ad8a",
  glass = "8cdbd6";

// A 3 m kit. Joinery is built in counter-local space. The front half of
// either side is a continuous accessible aisle shared with the service queue.
export function teaHouse(
  root: TransformNode,
  h: House,
  make: Factory,
  sign: (r: TransformNode, tea: boolean | "gift" | "lodge") => void,
) {
  const tone = {
    原木: "875b3d",
    赤陶: "a25434",
    青瓷: "366252",
    黛藍: "314e47",
  }[h.飾面];
  root.rotation.y = (h.turn * Math.PI) / 2;
  const part = (
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    b: number,
    d: number,
    shape = "box",
  ) => {
    const m = make(root, c, [x, y, z], [w, b, d], shape);
    m.name = "part";
    return m;
  };
  const s = [-1, 1];
  part(shadow, 0, 0.019, 0, 2.99, 0.07, 2.99);
  if (h.地面 === "木板") {
    for (let j = -6; j <= 6; j++)
      part(j % 3 ? oak : cedar, 0, 0.057, j * 0.228, 2.96, 0.026, 0.218);
  } else
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++)
        part(
          (i + j) % 2 ? linen : "a48762",
          i * 0.59,
          0.057,
          j * 0.59,
          0.57,
          0.026,
          0.57,
        );
  for (const i of s)
    for (const j of s) {
      const x = i * 1.31,
        z = j * 1.32;
      part(shadow, x, 0.16, z, 0.266, 0.2, 0.266);
      part(edge, x, 0.294, z, 0.221, 0.058, 0.221);
      if (h.柱組 === "束柱") {
        for (const f of s)
          for (const g of s)
            part(tone, x + 0.059 * f, 1.52, z + 0.059 * g, 0.092, 2.51, 0.092);
      } else
        part(
          h.柱組 === "方杉" ? cedar : tone,
          x,
          1.52,
          z,
          0.189,
          2.51,
          0.189,
          h.柱組 === "方杉" ? "box" : "pole",
        );
      for (const y of [0.41, 2.49, 2.61])
        part(y === 2.61 ? oak : edge, x, y, z, 0.233, 0.055, 0.233);
      part(tone, x, 2.72, z, 0.284, 0.15, 0.277);
      part(cedar, x - 0.143 * i, 2.565, z, 0.088, 0.51, 0.109).rotation.z =
        i * 0.69;
    }
  for (const i of s) {
    part(tone, 0, 2.84, 1.323 * i, 2.89, 0.154, 0.19);
    part(cedar, 1.306 * i, 2.84, 0, 0.18, 0.15, 2.81);
    part(edge, 0, 2.917, 1.39 * i, 2.92, 0.041, 0.055);
  }
  for (const side of [-1, 0, 1]) {
    const choice = side < 0 ? h.左牆 : side ? h.右牆 : h.後牆;
    if (choice === "敞開") continue;
    const width = side ? 1.18 : 2.49;
    const wall = (
      c: string,
      u: number,
      y: number,
      l: number,
      b: number,
      depth = 0.077,
    ) =>
      side
        ? part(c, side * 1.31, y, 0.686 + u, depth, b, l)
        : part(c, u, y, 1.32, l, b, depth);
    const height = choice === "木牆" ? 2.66 : 1.01;
    const n = Math.ceil(width / 0.173);
    for (let j = 0; j < n; j++)
      wall(
        j % 2 ? tone : cedar,
        ((j + 0.5 - n * 0.5) * width) / n,
        0.07 + height / 2,
        width / n - 0.005,
        height,
      );
    for (const y of [0.11, 1.081, 2.635])
      wall(cedar, 0, y, width, 0.104, 0.158);
    for (const i of s)
      wall(cedar, i * (width / 2 - 0.025), 1.41, 0.079, 2.67, 0.128);
    if (choice === "玻璃窗") {
      const pane = wall(glass, 0, 1.866, width - 0.076, 1.46, 0.031);
      const mat = pane.material as StandardMaterial;
      mat.alpha = 0.36;
      mat.specularColor.set(0.64, 0.74, 0.77);
      wall(edge, 0, 1.89, 0.055, 1.46);
      wall(edge, 0, 2.28, width, 0.038);
    }
    if (choice === "花格") {
      for (let j = -3; j <= 3; j++)
        wall(tone, (j * width) / 8, 1.876, 0.031, 1.479);
      for (let j = -1; j <= 1; j++)
        wall(tone, 0, 1.87 + 0.384 * j, width, 0.038);
    }
  }
  if (h.kind === "禮品店") giftBooth(root, make, h);
  else if (h.kind === "驛站") lodge(part, h);
  else {
    part(cedar, 0, 0.518, 0.657, 2.42, 0.94, 1.122);
    part("a48762", 0, 1.015, 0.665, 2.54, 0.088, 1.225);
    for (let i = -9; i <= 9; i++)
      part(i % 2 ? tone : oak, i * 0.126, 0.544, 0.09, 0.116, 0.799, 0.053);
    for (const y of [0.127, 0.928])
      part(edge, 0, y, 0.062, 2.443, 0.052, 0.079);
    if (h.家具 !== "無") {
      for (const j of s) part(cedar, j * 1.064, 1.73, 1.1, 0.072, 1.43, 0.301);
      if (h.家具 === "茶櫃") part(tone, 0, 1.738, 1.203, 2.151, 1.402, 0.053);
      for (const y of [1.09, 1.57, 2.02, 2.45]) {
        part(oak, 0, y, 1.072, 2.227, 0.06, 0.378);
        if (y < 2.4)
          for (let j = -3; j <= 3; j++) {
            const d = 0.199 + (j % 2) * 0.035;
            part(
              j % 2 ? linen : tone,
              j * 0.286,
              y + d / 2 + 0.025,
              1.036,
              0.205,
              d,
              0.205,
              "pole",
            );
            part(
              edge,
              j * 0.286,
              y + d + 0.043,
              1.036,
              0.182,
              0.038,
              0.182,
              "pole",
            );
          }
      }
      if (h.家具 === "茶櫃")
        for (const i of s)
          part(tone, i * 0.852, 1.76, 0.861, 0.418, 1.37, 0.081);
    }
    for (const i of s)
      for (const j of [0.41, 0.621, 0.821]) {
        part(
          linen,
          i * j,
          1.119,
          0.257,
          0.147,
          0.128,
          0.147,
          "pole",
        ).rotation.x = Math.PI;
        part("68482d", i * j, 1.183, 0.257, 0.112, 0.012, 0.112, "pole");
      }
  }
  if (h.門廊 === "側推門")
    for (const i of s) {
      part(cedar, i * 1.047, 1.158, -1.306, 0.368, 2.194, 0.065);
      for (let j = 0; j < 6; j++)
        part(linen, i * 1.047, 0.29 + j * 0.351, -1.35, 0.288, 0.312, 0.043);
      part(tone, i * 0.899, 1.121, -1.39, 0.038, 0.376, 0.059);
    }
  if (h.門廊 === "拱門")
    for (let j = -10; j <= 10; j++) {
      const a = j * 0.15;
      part(
        j % 2 ? tone : oak,
        1.22 * Math.sin(a),
        1.936 + 0.79 * Math.cos(a),
        -1.306,
        0.208,
        0.131,
        0.166,
      ).rotation.z = -Math.atan2(0.79 * Math.sin(a), 1.22 * Math.cos(a));
    }
  if (h.招牌 !== "吊燈" && h.招牌 !== "無") {
    part(cedar, 0, 2.55, -1.25, 2.38, 0.65, 0.14);
    sign(
      root,
      h.kind === "禮品店" ? "gift" : h.kind === "驛站" ? "lodge" : true,
    );
  }
  if (h.招牌 === "吊燈")
    for (const i of s) {
      const x = i * 0.988;
      part(cedar, x, 2.632, -1.302, 0.031, 0.33, 0.031);
      part(edge, x, 2.288, -1.302, 0.339, 0.426, 0.339, "round");
      for (const y of [2.091, 2.487])
        part(tone, x, y, -1.302, 0.167, 0.052, 0.167);
    }
  // Individually pitched ridges catch highlights across the roof. Parts
  // share the park's cedar and enamel batches after assembly.
  if (h.屋面 === "平頂") {
    part(tone, 0, 2.999, 0, 2.983, 0.138, 2.973);
    for (let j = -6; j <= 6; j++)
      part(cedar, j * 0.224, 3.092, 0, 0.04, 0.066, 2.95);
    for (const i of s) part(edge, 0, 3.114, i * 1.445, 2.948, 0.098, 0.072);
  } else {
    const count = h.屋面 === "拱棚" ? 18 : 2;
    function y(x: number) {
      return h.屋面 === "拱棚"
        ? 3.028 + 0.549 * (1 - (x / 1.44) ** 2)
        : 3.042 + 0.661 * (1 - Math.abs(x) / 1.44);
    }
    for (let j = 0; j < count; j++) {
      const x = -1.44 + (2.88 * j) / count,
        a = x + 2.88 / count;
      const b = (y(x) + y(a)) / 2;
      const angle = Math.atan2(y(a) - y(x), a - x);
      const width = Math.hypot(a - x, y(a) - y(x));
      part(
        h.屋面 === "拱棚" && j % 2 ? linen : tone,
        (x + a) / 2,
        b,
        0,
        width + 0.019,
        0.114,
        2.956,
      ).rotation.z = angle;
      for (const i of s)
        part(
          edge,
          (x + a) / 2,
          b - 0.044,
          1.463 * i,
          width + 0.016,
          0.164,
          0.054,
        ).rotation.z = angle;
      if (count === 2)
        for (let k = -6; k <= 6; k++)
          part(
            cedar,
            (x + a) / 2,
            b + 0.062,
            k * 0.213,
            width,
            0.059,
            0.043,
          ).rotation.z = angle;
    }
    for (const i of s)
      for (let j = -6; j <= 6; j++) {
        const top = y(j * 0.196) - 0.1;
        part(
          cedar,
          j * 0.196,
          (2.88 + top) / 2,
          1.273 * i,
          0.121,
          top - 2.88,
          0.057,
        );
      }
    part(cedar, 0, y(0) + 0.061, 0, 0.147, 0.094, 2.952);
  }
}
