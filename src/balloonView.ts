import {
  Mesh,
  VertexData,
  StandardMaterial,
  Color3,
  Vector3 as V,
  type Scene,
} from "@babylonjs/core";
import { boarding, height, flight, type Mooring } from "./balloon.ts";
import { transitMesh } from "./transitMesh.ts";

// Stitched gores on a pear-shaped gas envelope. The radial variation forms
// valleys along the seams and narrows the coloured chevrons near the crown.
function envelope(scene: Scene, dynamic: boolean) {
  const m = new Mesh("aurora • woven envelope", scene);
  const positions: number[] = [],
    indices: number[] = [],
    colors: number[] = [],
    normals: number[] = [];
  const panel = [
    "b33d29",
    "eb7a35",
    "ffd579",
    "fff0b1",
    "007875",
    "19484e",
  ].map((c) => Color3.FromHexString("#" + c));
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 24; j++) {
      const dye = [0, 1, 3, 4, 5, 4, 3, 1][i % 8];
      const band =
        j === 0 || j === 22
          ? 5
          : j === 1 || j === 21
            ? 2
            : j === 8 || j === 16
              ? 3
              : j === 9 || j === 15
                ? 5
                : j >= 10 && j <= 14
                  ? i % 2 === 0
                    ? 4
                    : 2
                  : dye;
      for (let k = 0; k < 5; k++) {
        const a = positions.length / 3;
        for (const [f, g] of [
          [k, j],
          [k + 1, j],
          [k + 1, j + 1],
          [k, j + 1],
        ]) {
          const theta = ((i + f / 5) * Math.PI) / 8,
            t = g / 24,
            phi = t * Math.PI;
          const radius =
            (0.36 * (1 - t) + 2.45 * Math.sin(phi) * (0.67 + 0.58 * t)) *
            (1 + 0.026 * Math.sin((f * Math.PI) / 5));
          const y =
            3.06 +
            5.7 * (0.5 - 0.5 * Math.cos(phi)) +
            (1 - Math.abs(f - 2.5) / 2.5) * 0.23 * Math.sin(phi) ** 5;
          positions.push(Math.cos(theta) * radius, y, Math.sin(theta) * radius);
          const c = panel[band],
            shade = f === 0 || f === 5 ? 0.85 : 1;
          colors.push(c.r * shade, c.g * shade, c.b * shade, 1);
        }
        indices.push(a, a + 1, a + 2, a, a + 2, a + 3);
      }
    }
  VertexData.ComputeNormals(positions, indices, normals);
  Object.assign(new VertexData(), {
    positions,
    indices,
    colors,
    normals,
  }).applyToMesh(m);
  const mat = new StandardMaterial("woven silk", scene);
  mat.specularColor.set(0.075, 0.075, 0.075);
  mat.backFaceCulling = false;
  m.material = mat;
  m.isPickable = false;
  if (dynamic) m.renderingGroupId = 1;
  return m;
}
export function balloonView(
  scene: Scene,
  dynamic: boolean,
  position: (p: number) => V,
) {
  const { box, round, batch } = transitMesh(scene, dynamic);
  const cedar = "6b412a",
    oak = "b27540",
    gold = "edb955",
    teal = "1a6762",
    iron = "203943",
    cream = "fff2bd";
  let pad: Mesh | undefined,
    car: Mesh | undefined,
    rope: Mesh | undefined,
    cloth: Mesh | undefined;
  function build() {
    box(iron, 0, 0.06, 0, 2.95, 0.12, 2.95);
    for (let i = -7; i <= 7; i++)
      box(i % 2 ? cedar : oak, 0, 0.145, i * 0.191, 2.92, 0.064, 0.18);
    for (const s of [-1, 1]) {
      box(teal, s * 1.39, 0.37, 0.22, 0.085, 0.48, 2.36);
      box(gold, s * 1.39, 0.64, 0.22, 0.125, 0.055, 2.36);
      for (const z of [-1.05, 1.24]) {
        round(iron, 1.39 * s, 0.51, z, 0.137, 0.8);
        round(cream, 1.39 * s, 1, z, 0.145, 0.21);
        round(gold, 1.39 * s, 1.13, z, 0.18, 0.05);
      }
      box(teal, s * 1.16, 0.53, -1.22, 0.27, 0.73, 0.25);
      box(gold, s * 1.16, 0.89, -1.22, 0.29, 0.055, 0.27);
    }
    round(iron, 0, 0.422, 1.18, 0.45, 1.27, true);
    for (const x of [-0.62, -0.42, 0.42, 0.62])
      round(gold, x, 0.422, 1.18, 0.51, 0.06, true);
    pad = batch("氣球 · 繫留坪");
    box(iron, 0, 0.036, 0, 1.93, 0.12, 1.62);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 10; i++) {
        box(
          i % 2 ? cedar : oak,
          0.934 * s,
          0.136 + i * 0.077,
          0,
          0.097,
          0.073,
          1.59,
        );
        box(
          i % 2 ? oak : cedar,
          0,
          0.136 + i * 0.077,
          0.78 * s,
          1.91,
          0.073,
          0.09,
        );
      }
      box(gold, 0.936 * s, 0.907, 0, 0.108, 0.073, 1.69);
      box(teal, 0, 0.907, 0.789 * s, 1.86, 0.073, 0.114);
      for (const t of [-1, 1]) {
        box(iron, 0.931 * s, 0.778, 0.786 * t, 0.118, 1.32, 0.12);
        const wire = box(iron, 0.713 * s, 2.11, 0.57 * t, 0.049, 1.96, 0.049);
        wire.rotation.z = s * 0.213;
        wire.rotation.x = -t * 0.22;
        round(gold, 0.931 * s, 1.44, 0.786 * t, 0.154, 0.13);
      }
    }
    round(teal, 0, 2.98, 0, 1.18, 0.22);
    round(gold, 0, 2.85, 0, 1.23, 0.066);
    car = batch("氣球 · 編藤吊籃");
    cloth = envelope(scene, dynamic);
    cloth.parent = car;
    round(iron, 0, 0.5, 0, 0.056, 1);
    rope = batch("氣球 · 牽引索");
  }
  return (l: Mooring | undefined, fraction: number) => {
    if (!l) {
      if (car?.isEnabled()) {
        car.setEnabled(false);
        pad!.setEnabled(false);
        rope!.setEnabled(false);
      }
      return;
    }
    if (!car) build();
    const p = position(l.site),
      stop = position(l.stop),
      delta = p.subtract(stop),
      yaw = Math.atan2(delta.x, delta.z);
    const t = l.elapsed ? Math.min(flight, l.elapsed + fraction) : 0;
    const lift = height(t),
      center = p.add(new V(0, 0.231 + lift, 0));
    pad!.setEnabled(true);
    car!.setEnabled(true);
    pad!.position = p;
    pad!.rotation.y = car!.rotation.y = yaw;
    car!.position = center;
    rope!.setEnabled(lift > 0.14);
    rope!.position = p.add(new V(0, 0.21, 0));
    rope!.scaling.y = lift;
    return {
      center,
      yaw,
      seat(id: number) {
        const i = l.riders.indexOf(id);
        if (i < 0) return;
        const u = (i - 1) * 0.54;
        const dest = center.add(
          new V(u * Math.cos(yaw), 0.106, -u * Math.sin(yaw)),
        );
        const start = stop.add(
          new V(
            0.6 * Math.sin(yaw) + 0.55 * u * Math.cos(yaw),
            0,
            0.6 * Math.cos(yaw) - 0.55 * u * Math.sin(yaw),
          ),
        );
        return V.Lerp(
          start,
          dest,
          Math.min(1, t / boarding, (flight - t) / boarding),
        );
      },
    };
  };
}
