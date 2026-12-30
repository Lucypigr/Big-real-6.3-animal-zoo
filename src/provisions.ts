import type { Feed } from "./trayMenu.ts";
import { baitBody } from "./bait.ts";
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
    yaw: (cell % 2 ? Math.PI : 0) + 0.31 * Math.sin(cell * 4.19 + 1),
    length: 0.91 + 0.08 * Math.cos(cell * 1.77),
    depth: 0.89 + 0.1 * Math.sin(cell * 2.37),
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
  offset = 0,
  step = 1,
) {
  const mesh = new Mesh("ration", scene);
  const positions: number[] = [],
    colors: number[] = [],
    uvs: number[] = [],
    indices: number[] = [],
    normals: number[] = [],
    ends = [0];
  let seed = 311;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  type RGB = [number, number, number];
  for (let portion = offset; portion < (bite ? 1 : 20); portion += step) {
    const slot = traySlot(portion);
    const x = bite ? 0 : slot.x,
      z = bite ? 0 : slot.z;
    const bait = !hay && !pellets;
    const angle = bite
      ? 0
      : bait
        ? -slot.yaw
        : (slot.cell % 2 ? Math.PI : 0) + (rand() - 0.5) * 0.64;
    const c = Math.cos(angle),
      s = Math.sin(angle);
    function point(
      u: number,
      v: number,
      w: number,
      tint: RGB,
      shade = 1,
      tx = 0,
      ty = 0,
    ) {
      if (bait) {
        uvs.push(tx, ty);
        if (!bite) {
          u *= slot.length;
          w *= slot.depth;
        }
      }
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
      baitBody(positions.length / 3, indices, point);
    }
    ends.push(indices.length);
  }
  VertexData.ComputeNormals(positions, indices, normals);
  Object.assign(new VertexData(), {
    positions,
    ...(uvs.length ? { uvs } : {}),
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
      held.rotation.y = slot.yaw;
      held.scaling.set(slot.length, 1, slot.depth);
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
  hay = false,
) {
  const { mesh } = build(scene, parent, material, false, dynamic, true, hay);
  mesh.name = "bite";
  mesh.setEnabled(false);
  return mesh;
}

// Round-robin slots keep mixed rations in one stock count. The last
// serving alone can change for an approaching animal. Reuse its mesh.
export function mixedProvisions(
  scene: Scene,
  parent: TransformNode,
  dry: StandardMaterial,
  bait: StandardMaterial,
  dynamic: boolean,
  menu: Feed[],
) {
  const bins = menu.map((kind, i) => {
    const material = kind === "魚料" ? bait : dry;
    const tray = build(
      scene,
      parent,
      material,
      kind === "顆粒",
      dynamic,
      false,
      kind === "植物",
      i,
      menu.length,
    );
    const next = build(
      scene,
      parent,
      material,
      kind === "顆粒",
      dynamic,
      true,
      kind === "植物",
    ).mesh;
    next.name = "next ration";
    next.setEnabled(false);
    tray.mesh.metadata = { kind };
    next.metadata = { kind };
    return { tray, next };
  });
  let last = -1,
    prior: Feed | undefined;
  return (stock: number, _shared = false, arriving?: Feed) => {
    if (stock === last && prior === arriving) return;
    last = stock;
    prior = arriving;
    const swap =
      stock > 0 &&
      arriving &&
      menu.includes(arriving) &&
      menu[(stock - 1) % menu.length] !== arriving;
    const prefix = stock - Number(!!swap);
    bins.forEach(({ tray, next }, i) => {
      tray.serve(Math.max(0, Math.ceil((prefix - i) / menu.length)));
      const show = !!swap && menu[i] === arriving;
      next.setEnabled(show);
      if (show) {
        const slot = traySlot(stock - 1);
        next.position.set(slot.x, 0.105, slot.z);
        next.rotation.y = slot.yaw;
        if (arriving === "魚料") next.scaling.set(slot.length, 1, slot.depth);
      }
    });
  };
}
