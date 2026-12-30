import {
  Mesh,
  StandardMaterial,
  VertexData,
  type Scene,
} from "@babylonjs/core";
import type { World } from "./world.ts";
import {
  blade,
  flight,
  leafSeason,
  leafSites,
  stride,
  triangles,
  type CrownSite,
} from "./leafFall.ts";

export function autumnLeaves(
  scene: Scene,
  cache: boolean,
  trees: ReadonlyMap<number, CrownSite>,
) {
  let layer: Mesh | undefined;
  let animate: ReturnType<typeof create> | undefined;
  const material = new StandardMaterial("fallen foliage", scene);
  material.backFaceCulling = false;
  material.specularColor.setAll(0);
  function create(w: World) {
    const leaves = leafSites(w, trees);
    if (!leaves.length) return () => {};
    const positions = new Float32Array(leaves.length * stride);
    const colors: number[] = [],
      indices: number[] = [],
      normals: number[] = [];
    leaves.forEach((leaf, i) => {
      blade(w.land, leaf, Infinity, 0, positions, i * stride);
      for (const k of triangles) indices.push((i * stride) / 3 + k);
      for (let j = 0; j < stride / 3; j++) {
        const tone = (j === 0 ? 0.62 : 1) * (0.8 + 0.2 * leaf.amber);
        colors.push(tone, (0.26 + 0.45 * leaf.amber) * tone, 0.075 * tone, 1);
        normals.push(0, 1, 0);
      }
    });
    const mesh = (layer = new Mesh("autumn leaves", scene));
    Object.assign(new VertexData(), {
      positions,
      colors,
      normals,
      indices,
    }).applyToMesh(mesh);
    mesh.setVerticesData("position", positions, true, 3);
    mesh.material = material;
    mesh.isPickable = false;
    mesh.alwaysSelectAsActiveMesh = true;
    if (cache) mesh.renderingGroupId = 1;
    const buffer = mesh.getVertexBuffer("position")!;
    let last = -1,
      previous = 0;
    return (elapsed: number, limit: number, wind: number, reduced: boolean) => {
      let count = previous;
      while (count > 0 && leaves[count - 1].start > limit) count--;
      while (count < leaves.length && leaves[count].start <= limit) count++;
      const end = Math.max(previous, count);
      if (
        previous === count &&
        last === (reduced ? -1 : elapsed) &&
        mesh.isEnabled() === count > 0
      )
        return;
      previous = count;
      mesh.setEnabled(count > 0);
      mesh.subMeshes[0].indexCount = count * triangles.length;
      // Restore previous airborne blades on jumps, pause and reduced motion.
      let first = end,
        after = 0;
      for (let i = end - 1; i >= 0; i--) {
        const leaf = leaves[i];
        const was = last >= leaf.start && last < leaf.start + flight;
        const flying = i < count && !reduced && elapsed < leaf.start + flight;
        if (!was && !flying) {
          if (last < 0 || leaf.start + flight <= Math.min(last, elapsed)) break;
          continue;
        }
        blade(
          w.land,
          leaf,
          flying ? elapsed : Infinity,
          wind,
          positions,
          i * stride,
        );
        first = i;
        after = Math.max(after, i + 1);
      }
      last = reduced ? -1 : elapsed;
      // Sorted release times keep the moving leaves in one compact range.
      if (after > first)
        scene
          .getEngine()
          .updateDynamicVertexBuffer(
            buffer.getBuffer()!,
            positions.subarray(first * stride, after * stride),
            first * stride * 4,
          );
    };
  }
  return {
    reset() {
      layer?.dispose();
      layer = undefined;
      animate = undefined;
    },
    draw(w: World, fraction: number, wind: number, reduced: boolean) {
      const c = w.climate;
      const state = c && leafSeason(c.region, w.time + fraction, c.snow ?? 0);
      if (!state) {
        if (layer || animate) this.reset();
        return;
      }
      animate ??= create(w);
      animate(state.elapsed, state.limit, wind, reduced);
    },
  };
}
