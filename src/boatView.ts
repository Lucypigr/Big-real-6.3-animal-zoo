import {
  Mesh,
  Vector3 as V,
  VertexData,
  Color3,
  StandardMaterial,
  type Scene,
} from "@babylonjs/core";
import { board, duration, progress, type Cruise } from "./boat.ts";
import { transitMesh } from "./transitMesh.ts";

// A double-ended displacement hull with flared chines, painted strakes
// and a narrow gunwale. Both ends can lead, so no turn at a tight bank.
function hull(scene: Scene, dynamic: boolean) {
  const m = new Mesh("溪行・雙頭船殼", scene);
  const positions: number[] = [],
    normals: number[] = [],
    indices: number[] = [],
    colors: number[] = [];
  const rings = [
    [0, -0.36],
    [0.65, -0.19],
    [0.97, 0.19],
    [1, 0.23],
    [1, 0.31],
    [1, 0.34],
    [1, 0.49],
    [1, 0.54],
    [0.9, 0.54],
    [0.86, 0.17],
    [0, 0.17],
  ];
  const stripes = [
    "253339",
    "195354",
    "d59c4c",
    "e4ead2",
    "e8b54f",
    "1a6863",
    "b46b36",
    "ecb362",
    "754326",
    "c38a52",
  ].map((s) => Color3.FromHexString("#" + s));
  for (const side of [-1, 1])
    for (let i = -16; i < 16; i++)
      for (let j = 0; j < stripes.length; j++) {
        const c = stripes[j],
          a = positions.length / 3;
        for (const [u, b] of [
          [i, j],
          [i + 1, j],
          [i + 1, j + 1],
          [i, j + 1],
        ]) {
          const t = u / 16,
            [r, y] = rings[b],
            end = t ** 4;
          positions.push(
            side * r * (0.79 - 0.68 * end),
            y + 0.116 * end,
            1.38 * t,
          );
          colors.push(c.r, c.g, c.b, 1);
        }
        if (side === 1) indices.push(a, a + 2, a + 1, a, a + 3, a + 2);
        else indices.push(a, a + 1, a + 2, a, a + 2, a + 3);
      }
  VertexData.ComputeNormals(positions, indices, normals);
  Object.assign(new VertexData(), {
    positions,
    normals,
    indices,
    colors,
  }).applyToMesh(m);
  const mat = new StandardMaterial("艙面琺瑯", scene);
  mat.specularColor.set(0.19, 0.18, 0.15);
  mat.backFaceCulling = false;
  m.material = mat;
  m.isPickable = false;
  if (dynamic) m.renderingGroupId = 1;
  return m;
}
export function boatView(
  scene: Scene,
  dynamic: boolean,
  position: (p: number) => V,
) {
  const { box, round, batch } = transitMesh(scene, dynamic);
  let pier: Mesh | undefined, launch: Mesh | undefined;
  const oak = "b1723e",
    cedar = "794221",
    cream = "fff1ce",
    teal = "145d60",
    brass = "e8ad51",
    iron = "233836";
  function build() {
    for (let i = 0; i < 6; i++)
      box(i % 2 ? oak : cedar, 0, 0.16, 0.94 + i * 0.126, 1.38, 0.092, 0.117);
    for (const s of [-1, 1]) {
      round(iron, s * 0.67, 0.29, 1.21, 0.13, 0.94);
      round(brass, s * 0.67, 0.71, 1.21, 0.165, 0.082);
      round(cream, s * 0.67, 0.88, 1.21, 0.135, 0.24);
      round(teal, s * 0.67, 1.03, 1.21, 0.18, 0.06);
    }
    pier = batch("溪行・浮橋");
    for (const side of [-1, 1]) {
      box(teal, 0, 0.32, 1.36 * side, 0.231, 0.61, 0.098);
      box(brass, 0, 0.66, 1.36 * side, 0.24, 0.083, 0.116);
      round(iron, 0, 0.73, 1.23 * side, 0.093, 0.19);
      round(brass, 0, 0.82, 1.23 * side, 0.15, 0.03);
      for (let i = -1; i <= 1; i++)
        box(oak, 0, 0.58, 0.47 * side + i * 0.134, 1.29, 0.09, 0.125);
      box(cedar, 0, 0.37, 0.47 * side, 1.19, 0.4, 0.08);
      box(cedar, 0, 0.807, 0.68 * side, 1.31, 0.285, 0.08);
      box(brass, 0, 0.968, 0.68 * side, 1.32, 0.044, 0.091);
      for (const end of [-1, 1]) {
        round(iron, 0.663 * side, 1.22, 0.737 * end, 0.043, 1.5);
        round(brass, 0.663 * side, 0.612, 0.737 * end, 0.08, 0.15);
        round("e8511b", 0.765 * side, 0.258, 0.66 * end, 0.123, 0.378);
        round(cream, 0.765 * side, 0.344, 0.66 * end, 0.127, 0.055);
      }
      box(teal, side * 0.741, 1.826, 0, 0.065, 0.12, 1.92);
      for (let i = -5; i <= 5; i++) {
        const rib = box(
          i % 2 ? teal : cream,
          side * 0.375,
          1.938,
          i * 0.17,
          0.798,
          0.054,
          0.17,
        );
        rib.rotation.z = -side * 0.18;
      }
    }
    box(brass, 0, 2.025, 0, 0.058, 0.065, 1.976);
    launch = batch("溪行・條紋篷");
    hull(scene, dynamic).parent = launch;
  }
  return (l: Cruise | undefined, fraction: number) => {
    if (!l) {
      if (launch?.isEnabled()) {
        pier!.setEnabled(false);
        launch.setEnabled(false);
      }
      return;
    }
    if (!launch) build();
    pier!.setEnabled(true);
    launch!.setEnabled(true);
    const origin = position(l.site),
      stop = position(l.stop),
      bank = stop.subtract(origin);
    pier!.position = origin;
    pier!.rotation.y = Math.atan2(bank.x, bank.z);
    const t = l.elapsed ? Math.min(duration(l), l.elapsed + fraction) : 0;
    // Round each 90-degree elbow with a quadratic arc inside its water cell.
    function point(s: number) {
      const i = Math.round(s),
        f = s - i,
        c = position(l!.path[i]),
        a = position(l!.path[Math.max(i - 1, 0)]),
        b = position(l!.path[Math.min(i + 1, l!.path.length - 1)]);
      if (!i) return V.Lerp(c, b, f);
      if (i === l!.path.length - 1) return V.Lerp(c, a, -f);
      return c
        .add(a.subtract(c).scale(0.5 * (0.5 - f) ** 2))
        .add(b.subtract(c).scale(0.5 * (0.5 + f) ** 2));
    }
    const s = progress(l, t),
      center = point(s),
      delta = point(Math.min(l.path.length - 1, s + 0.01)).subtract(
        point(Math.max(0, s - 0.01)),
      ),
      yaw = Math.atan2(delta.x, delta.z);
    center.y += 0.046 + 0.014 * Math.sin(t * 0.37);
    launch!.position = center;
    launch!.rotation.y = yaw;
    return {
      center,
      yaw,
      seat(id: number, h: number) {
        const n = l.riders.indexOf(id);
        if (n < 0) return;
        const phase = Math.min(1, t / board, (duration(l) - t) / board);
        const side = n % 2 ? 0.314 : -0.314,
          front = n < 2 ? -0.46 : 0.46;
        const dest = center.add(
          new V(
            side * Math.cos(yaw) + front * Math.sin(yaw),
            phase < 1 ? 0.22 : 0.631 - 0.866 * h,
            front * Math.cos(yaw) - side * Math.sin(yaw),
          ),
        );
        // Walk via the road before stepping across the gangway, including after a reload.
        const from = l.embark?.[n];
        const berth =
          from && t < board
            ? phase < 0.45
              ? V.Lerp(new V(from[0], stop.y, from[1]), stop, phase / 0.45)
              : V.Lerp(stop, dest, (phase - 0.45) / 0.55)
            : V.Lerp(stop, dest, phase);
        return {
          position: berth,
          yaw:
            phase < 1
              ? pier!.rotation.y + Math.PI
              : yaw + (n < 2 ? 0 : Math.PI),
          standing: phase < 1,
        };
      },
    };
  };
}
