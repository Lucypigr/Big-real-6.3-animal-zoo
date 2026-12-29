import { familySlot } from "./sharing.ts";
import {
  Mesh,
  VertexData,
  type Scene,
  type StandardMaterial,
  type TransformNode,
} from "@babylonjs/core";

export function traySlot(portion: number) {
  const cell = (portion * 7 + 7) % 20;
  return {
    x: ((cell % 5) - 2) * 0.249,
    z: (Math.floor(cell / 5) - 1.5) * 0.188,
    cell,
  };
}

// One indexed mesh per tray. Each serving occupies a contiguous index range,
// so consuming food does not allocate meshes or redraw the fixed scenery.
function build(
  scene: Scene,
  parent: TransformNode,
  material: StandardMaterial,
  pellets: boolean,
  dynamic: boolean,
  bite = false,
  hay = false,
) {
  const mesh = new Mesh("ration", scene);
  const positions: number[] = [],
    colors: number[] = [],
    indices: number[] = [],
    normals: number[] = [],
    ends = [0];
  let seed = 311;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  type RGB = [number, number, number];
  for (let portion = 0; portion < (bite ? 1 : 20); portion++) {
    const slot = traySlot(portion);
    const x = bite ? 0 : slot.x,
      z = bite ? 0 : slot.z;
    const angle = bite
      ? 0
      : (slot.cell % 2 ? Math.PI : 0) + (rand() - 0.5) * 0.64;
    const c = Math.cos(angle),
      s = Math.sin(angle);
    function point(u: number, v: number, w: number, tint: RGB, shade = 1) {
      positions.push(
        x + c * u - s * w,
        (bite ? -0.021 : 0.084) + v,
        z + s * u + c * w,
      );
      colors.push(tint[0] * shade, tint[1] * shade, tint[2] * shade, 1);
    }
    function join(start: number, count: number, n: number) {
      for (let i = 0; i < count - 1; i++)
        for (let j = 0; j < n; j++) {
          const a = start + i * n + j,
            b = start + i * n + ((j + 1) % n);
          indices.push(a, b, a + n, b, b + n, a + n);
        }
    }
    if (hay) {
      for (let j = 0; j < 24; j++) {
        const base = positions.length / 3,
          h = 0.018 + rand() * 0.072,
          w = (rand() - 0.5) * 0.132;
        const tint: RGB =
          rand() < 0.55 ? [0.57, 0.42, 0.092] : [0.31, 0.336, 0.076];
        for (let k = -1; k <= 1; k++) {
          const v = h * (1 - 0.32 * k * k),
            z = w + k * 0.029 * rand();
          point(0.114 * k, v, z - 0.008, tint);
          point(0.114 * k, v + 0.012, z, tint, 1.18);
          point(0.114 * k, v, z + 0.008, tint, 0.75);
        }
        join(base, 3, 3);
      }
    } else if (pellets) {
      for (let k = 0; k < 10; k++) {
        const start = positions.length / 3;
        const u = 0.066 * Math.cos(k * 2.4) * Math.sqrt(k / 10),
          w = 0.068 * Math.sin(k * 2.4) * Math.sqrt(k / 10);
        const tint: RGB =
          rand() < 0.3 ? [0.85, 0.52, 0.21] : [0.54, 0.28, 0.094];
        const r = 0.012 + rand() * 0.008;
        for (const scale of [-0.92, 0, 0.92]) {
          for (let j = 0; j < 5; j++) {
            const a = (j * 2 * Math.PI) / 5,
              rad = r * (scale ? 0.48 : 1);
            point(
              u + rad * Math.cos(a),
              r * (1 + scale),
              w + rad * Math.sin(a),
              tint,
              0.72 + scale * 0.28,
            );
          }
        }
        join(start, 3, 5);
        for (let j = 1; j < 4; j++)
          indices.push(start + 10, start + 10 + j, start + 11 + j);
      }
    } else {
      // Small silvery forage fish lying on their flank, dark dorsum, pale belly.
      const start = positions.length / 3;
      const profile = [
        [-0.09, 0.006],
        [-0.065, 0.011],
        [-0.023, 0.029],
        [0.034, 0.032],
        [0.073, 0.027],
        [0.093, 0.017],
        [0.104, 0.002],
      ];
      const tint: RGB = [0.49, 0.63, 0.65];
      for (const [u, r] of profile)
        for (let j = 0; j < 10; j++) {
          const a = (j * 2 * Math.PI) / 10;
          const w = Math.sin(a),
            v = Math.cos(a);
          point(
            u,
            0.021 + r * v * 0.64,
            r * w + 0.006 * Math.cos(31 * u),
            w < -0.48
              ? [0.15, 0.26, 0.29]
              : w > 0.48
                ? [0.86, 0.83, 0.68]
                : tint,
            0.88 + 0.1 * v + 0.06 * rand(),
          );
        }
      join(start, profile.length, 10);
      const tail = positions.length / 3;
      for (const [u, w] of [
        [-0.071, -0.004],
        [-0.114, -0.032],
        [-0.102, -0.006],
        [-0.115, 0.021],
      ])
        point(u, 0.02, w, [0.24, 0.34, 0.33]);
      indices.push(tail, tail + 1, tail + 2, tail, tail + 2, tail + 3);
      for (const [radius, y, tint] of [
        [0.008, 0.039, [0.89, 0.77, 0.46]],
        [0.004, 0.04, [0.025, 0.032, 0.033]],
      ] as const) {
        const eye = positions.length / 3;
        for (let j = 0; j < 7; j++)
          point(
            0.076 + radius * Math.cos((j * 2 * Math.PI) / 7),
            y,
            -0.01 + radius * Math.sin((j * 2 * Math.PI) / 7),
            [...tint],
          );
        for (let j = 1; j < 6; j++) indices.push(eye, eye + j, eye + j + 1);
      }
    }
    ends.push(indices.length);
  }
  VertexData.ComputeNormals(positions, indices, normals);
  Object.assign(new VertexData(), {
    positions,
    colors,
    indices,
    normals,
  }).applyToMesh(mesh);
  mesh.material = material;
  mesh.parent = parent;
  mesh.isPickable = false;
  mesh.receiveShadows = true;
  if (dynamic) mesh.renderingGroupId = 1;
  let last = -1;
  const serve = (amount: number) => {
    const count = Math.min(amount, ends.length - 1);
    if (last === count) return;
    last = count;
    mesh.setEnabled(count > 0);
    mesh.subMeshes[0].indexCount = ends[count];
  };
  return { serve, mesh };
}

export function provisions(
  scene: Scene,
  parent: TransformNode,
  material: StandardMaterial,
  pellets: boolean,
  dynamic: boolean,
  hay = false,
) {
  const tray = build(scene, parent, material, pellets, dynamic, false, hay);
  let held: Mesh | undefined;
  return (stock: number, shared = false) => {
    tray.serve(stock - Number(shared));
    if (shared && !held) {
      held = mouthful(scene, parent, material, dynamic);
      held.name = "family portion";
      const slot = traySlot(familySlot);
      held.position.set(slot.x, 0.105, slot.z);
    }
    held?.setEnabled(shared);
  };
}
export function mouthful(
  scene: Scene,
  parent: TransformNode,
  material: StandardMaterial,
  dynamic: boolean,
) {
  const { mesh } = build(scene, parent, material, false, dynamic, true);
  mesh.name = "bite";
  mesh.setEnabled(false);
  return mesh;
}
