import {
  Matrix,
  Vector3,
  type Mesh,
  type Scene,
  type Camera,
  type Plane,
} from "@babylonjs/core";
import { N, type World } from "./world.ts";
import { pitch, step } from "./terrain.ts";

// A downward frustum is a convex pyramid. If both the eye and the four
// intersections with a plane below every pond are inside the park, each
// ray must meet an opaque tile or cliff before reaching the horizon.
export function enclosed(
  eye: Vector3,
  transform: Matrix,
  low: number,
  high: number,
) {
  const edge = (N * pitch) / 2 - 0.05;
  if (
    eye.y <= high + 0.15 ||
    Math.abs(eye.x) >= edge ||
    Math.abs(eye.z) >= edge
  )
    return false;
  const inv = Matrix.Invert(transform);
  for (const u of [-1, 1])
    for (const v of [-1, 1]) {
      const p = Vector3.TransformCoordinates(new Vector3(u, v, 0.5), inv);
      const dy = eye.y - p.y;
      if (!(dy > 1e-5)) return false;
      const t = (eye.y - low) / dy;
      if (!(
        Math.abs(eye.x + t * (p.x - eye.x)) < edge &&
        Math.abs(eye.z + t * (p.z - eye.z)) < edge
      ))
        return false;
    }
  return true;
}

type Bounds = { lo: Vector3; hi: Vector3 };
function visible({ lo, hi }: Bounds, planes: Plane[]) {
  for (const plane of planes) {
    const { x, y, z } = plane.normal;
    if (
      plane.d +
        x * (x >= 0 ? hi.x : lo.x) +
        y * (y >= 0 ? hi.y : lo.y) +
        z * (z >= 0 ? hi.z : lo.z) <
      -0.02
    )
      return false;
  }
  return true;
}

// Only immutable, unpickable, world-space batches. Keep one draw per
// material. The CPU copy and vertex order never change.
export function blocks(
  mesh: Mesh,
  ends?: number[],
  distant?: Map<number, number[]>,
) {
  const original = mesh.getIndices()!,
    pos = mesh.getVerticesData("position")!;
  const Index = mesh.getTotalVertices() > 65535 ? Uint32Array : Uint16Array;
  const src = new Index(original),
    dest = new Index(src.length);
  const groups: (Bounds & {
    data: Uint16Array | Uint32Array;
    active: boolean;
    far?: Uint16Array | Uint32Array;
    small: boolean;
  })[] = [];
  for (let i = 0; i < src.length;) {
    const end = ends?.[groups.length] ?? Math.min(src.length, i + 96);
    const lo = new Vector3(Infinity, Infinity, Infinity),
      hi = lo.scale(-1);
    for (let j = i; j < end; j++) {
      const k = 3 * src[j];
      lo.minimizeInPlaceFromFloats(pos[k], pos[k + 1], pos[k + 2]);
      hi.maximizeInPlaceFromFloats(pos[k], pos[k + 1], pos[k + 2]);
    }
    const simple = distant?.get(groups.length);
    groups.push({
      lo,
      hi,
      data: src.subarray(i, end),
      active: true,
      far: simple ? new Index(simple) : undefined,
      small: false,
    });
    i = end;
  }
  mesh.setIndices(src, null, true);
  return (
    planes: Plane[] | null,
    force: boolean,
    obstructs?: (lo: Vector3, hi: Vector3) => boolean,
    eye?: Vector3,
  ) => {
    let changed = force;
    for (const b of groups) {
      const active =
        (!planes || visible(b, planes)) && !obstructs?.(b.lo, b.hi);
      // Separate enter and exit distances avoid switching on every orbit near the threshold.
      const small = !!(
        eye &&
        b.far &&
        Vector3.DistanceSquared(eye, b.lo) > (b.small ? 16 * 16 : 20 * 20)
      );
      if (active !== b.active || small !== b.small) {
        b.small = small;
        b.active = active;
        changed = true;
      }
    }
    if (!changed) return;
    let count = 0;
    for (const b of groups)
      if (b.active) {
        const selected = b.small ? b.far! : b.data;
        dest.set(selected, count);
        count += selected.length;
      }
    mesh.updateIndices(dest, 0, true);
    mesh.subMeshes[0].indexCount = count;
    return true;
  };
}

export function visibility(scene: Scene, cam: Camera) {
  let batches: ReturnType<typeof blocks>[] = [];
  let low = 0,
    high = 0,
    dirty = true,
    bounded = false;
  const last = Matrix.Zero();
  const hidden: Mesh[] = [];
  const horizon = ["forest floor", "mist ridges", "valley sky"].map(
    (name) => scene.getMeshByName(name) as Mesh,
  );
  function restore() {
    for (const m of hidden) m.isVisible = true;
    hidden.length = 0;
  }
  function reset() {
    for (const update of batches) update(null, true);
    dirty = true;
  }
  scene.getEngine().onContextRestoredObservable.add(() => {
    dirty = true;
  });
  scene.onBeforeCameraRenderObservable.add((camera) => {
    if (cam !== camera || scene.shadowsEnabled) return;
    const transform = scene.getTransformMatrix();
    if (dirty || !last.equals(transform)) {
      for (const update of batches) update(scene.frustumPlanes, dirty);
      bounded = enclosed(camera.globalPosition, transform, low, high);
      last.copyFrom(transform);
      dirty = false;
    }
    if (bounded) {
      for (const m of horizon)
        if (m.isVisible && m.isReady(true)) {
          hidden.push(m);
          m.isVisible = false;
        }
    }
  });
  scene.onAfterCameraRenderObservable.add(restore);
  return {
    reset,
    rebuild(land: World["land"], meshes: Mesh[]) {
      const heights = land.map(
        (t) => t.h * step - (t.type === "池塘" ? 1.32 : 0),
      );
      low = Math.min(...heights) - 0.08;
      high = Math.max(...heights);
      // Fadeable fence rails must keep the original transparent draw.
      batches = meshes
        .filter(
          (m) =>
            !m.isPickable &&
            m.subMeshes.length === 1 &&
            m.getTotalIndices() >= 2400 &&
            ["gravel bank", "round_merged"].includes(m.name) &&
            m.getWorldMatrix().isIdentity() &&
            !m.skeleton,
        )
        .map((m) => blocks(m));
      dirty = true;
    },
  };
}

// Clip the finite eye-to-subject segment, so scenery behind the subject stays.
export function blocksSight(eye: Vector3, to: Vector3, lo: Vector3, hi: Vector3) {
  let start = 0, end = 1;
  for (const k of ["x", "y", "z"] as const) {
    const d = to[k] - eye[k];
    const left = lo[k] - 0.11 - eye[k],
      right = hi[k] + 0.11 - eye[k];
    if (Math.abs(d) < 1e-7) {
      if (left > 0 || right < 0) return false;
      continue;
    }
    start = Math.max(start, (d > 0 ? left : right) / d);
    end = Math.min(end, (d > 0 ? right : left) / d);
    if (start > end) return false;
  }
  return true;
}
