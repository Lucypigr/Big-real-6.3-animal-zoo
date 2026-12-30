import { width as sideOf, shiftTile as moveBy } from "./board.ts";
import {surfaceLayer} from "./surface.ts";
import { substrate, type Patch } from "./habitat.ts";
import { DynamicTexture, Texture, type Scene } from "@babylonjs/core";
import { center, pitch, grade, verge } from "./terrain.ts";
import { N, x, z, type Species, type World } from "./world.ts";

// The first UV set scales per material. The second UV set instead spans the
// entire park, including vertical faces at the edge of raised plots.
export function shadeUV(positions: ArrayLike<number>,size=N as number) {
  const uv = new Float32Array((positions.length / 3) * 2);
  for (let i = 0; i < positions.length; i += 3) {
    uv[(i / 3) * 2] = 7.5/size + positions[i] / (pitch * size);
    uv[(i / 3) * 2 + 1] = 7.5/size + positions[i + 2] / (pitch * size);
  }
  return uv;
}
export function understory(scene: Scene) {
  const size = 512;
  const paint=surfaceLayer(size);
  const texture = new DynamicTexture("ground occlusion", size, scene, true);
  texture.coordinatesIndex = 1;
  texture.wrapU = texture.wrapV = Texture.CLAMP_ADDRESSMODE;
  const c = texture.getContext() as CanvasRenderingContext2D;
  // Soft, direction-independent contact and canopy shade only. Moving sun
  // shadows remain the responsibility of the live shadow pass.
  function shade(
    u: number,
    v: number,
    r: number,
    s: number,
    strength: number,
    color = "21,28,39",
  ) {
    c.save();
    c.translate(u, v);
    c.scale(r, s);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, "rgba(" + color + "," + strength + ")");
    g.addColorStop(0.55, "rgba(" + color + "," + strength * 0.48 + ")");
    g.addColorStop(1, "rgba(" + color + ",0)");
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  function update(
    land: World["land"],
    trees: Map<
      number,
      {
        rotation: { y: number };
        scaling: { y: number };
        position: { x: number; z: number };
      }
    >,
    patches: Patch[],
    zones: ReadonlyMap<number, Species>,
    fringe: readonly {
      position: { x: number; z: number };
      scaling: { y: number };
    }[],
    project?: (
      c: CanvasRenderingContext2D,
      trees: { x: number; z: number; scale: number; yaw: number }[],
    ) => void,
  ) {
    const N=sideOf(land), scale = size / (pitch * N),origin=size*7.5/N;
    c.setTransform(scale, 0, 0, scale, origin, origin);
    c.fillStyle = "#fff";
    c.fillRect(-pitch * N, -pitch * N, pitch * N * 2, pitch * N * 2);
    // Carry the perimeter shade across the apron seam, on the existing UV2
    // layer. Leave the south entrance legible and all navigation unchanged.
    const boundary = pitch * N * 0.5, middle=boundary-22.5;
    for (const t of fringe) {
      const { x, z } = t.position;
      const radius = 3.5 * t.scaling.y;
      if (Math.max(Math.abs(x-middle), Math.abs(z-middle)) < boundary + radius)
        shade(x, z, radius, radius, 0.78, "9,19,27");
    }
    for (let i = 0; i < N * 2; i++) {
      const along = (i + 0.5) * pitch * 0.5 - boundary + middle;
      for (const sign of [-1, 1]) {
        const width = 4.6 + Math.sin(i * 1.32 + sign) * 1.15;
        shade(middle+sign * boundary, along, width, 2.9, 0.49, "30,66,45");
        if (sign === 1 || Math.abs(along) > 2.8)
          shade(along, middle+sign * boundary, 2.9, width, 0.49, "30,66,45");
      }
    }
    // Break up the scan repeat without a new texture or an extra draw.
    // Seed by plot so rebuilding a neighbouring path keeps the same patches.
    land.forEach(({ type }, p) => {
      if (type !== "草地" && type !== "林木") return;
      const u = center(x(p)),
        v = center(z(p));
      const a = Math.sin(p * 22.614),
        b = Math.cos(p * 17.31);
      const species = zones.get(p);
      const bed = species && substrate(land, p, species);
      if (bed) {
        shade(
          u + a * 0.28,
          v + b * 0.28,
          2.64 + b * 0.25,
          2.52 + a * 0.24,
          0.83,
          bed.base,
        );
        shade(u - b * 0.84, v - a * 0.85, 1.48, 0.94, 0.64, bed.fleck);
        if (bed.wet)
          shade(u + a * 0.72, v + b * 0.72, 1.38, 1.22, 0.36, "72,91,54");
        return;
      }
      shade(u + a, v + b, 2.1 + b * 0.68, 1.9 + a * 0.57, 0.34, "74,118,50");
      if (a > 0) shade(u - b, v - a, 1.46, 0.94, 0.41, "228,173,102");
    });
    paint(c,land);
    for (const { u, v, r, tint, opacity } of patches)
      shade(u, v, 1.23 * r, r, opacity ?? 0.66, tint);
    for (const [p, t] of trees) {
      const a = center(x(p)) + t.position.x,
        b = center(z(p)) + t.position.z,
        s = t.scaling.y;
      shade(a, b, 3.45 * s, 3.24 * s, 0.31, "17,43,61");
      for (let j = 0; j < 9; j++) {
        const angle = j * 2.4 + p;
        shade(
          a + Math.cos(angle) * 1.7 * s,
          b + Math.sin(angle) * 1.7 * s,
          1.65 * s,
          1.45 * s,
          0.13,
        );
      }
      shade(a, b, 0.95 * s, 0.95 * s, 0.65);
    }
    land.forEach(({ type, h }, p) => {
      const u = center(x(p)),
        v = center(z(p));
      if (type === "食臺") shade(u, v, 1.26, 0.88, 0.85);
      if (type === "圍欄" || type === "工作門") shade(u, v, 0.61, 0.61, 0.51);
      if (["茶屋", "禮品店", "入口", "觀景臺"].includes(type)) {
        shade(u, v, 2.94, 2.6, type === "觀景臺" ? 0.34 : 0.57);
        for (const i of [-1, 1])
          for (const j of [-1, 1])
            shade(u + 1.24 * i, v + 1.2 * j, 0.53, 0.53, 0.53);
      }
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        if (x(p) + dx < 0 || x(p) + dx >= N) continue;
        const q = moveBy(p,dx,dz),
          next = land[q];
        if (!next) continue;
        const bank = next.type === "池塘" && next.h === h && type !== "池塘";
        if (!bank && next.h <= h) continue;
        // A grassy ramp meets the lower ground without a cliff. Keep
        // shoreline moisture, but never paint a dark square over a crest.
        if (grade(land, p, q)) continue;
        const slope = verge(land, q, p);
        if (slope && type !== "池塘") continue;
        const r = bank ? 0.79 : 0.52;
        for (let j = -3; j <= 3; j++) {
          const d = j * 0.45;
          shade(
            u + 1.5 * dx + dz * d,
            v + 1.5 * dz + dx * d,
            dx ? r : 0.7,
            dz ? r : 0.7,
            bank ? 0.29 : slope ? 0.16 : 0.38,
            bank || slope ? "32,28,16" : undefined,
          );
        }
      }
    });
    project?.(
      c,
      Array.from(trees, ([p, t]) => ({
        x: center(x(p)) + t.position.x,
        z: center(z(p)) + t.position.z,
        scale: t.scaling.y,
        yaw: t.rotation.y,
      })),
    );
    texture.update(false);
  }
  return { texture, update };
}

// Static perimeter trees live outside the editable grid. Bake their canopy
// footprints only once and use the forest floor's unscaled second UV set.
export function forestShade(
  scene: Scene,
  trees: readonly {
    position: { x: number; z: number };
    scaling: { y: number };
  }[],
) {
  const size = 256;
  const texture = new DynamicTexture("forest occlusion", size, scene, true);
  texture.coordinatesIndex = 1;
  texture.wrapU = texture.wrapV = Texture.CLAMP_ADDRESSMODE;
  const c = texture.getContext() as CanvasRenderingContext2D;
  c.setTransform(size / 100, 0, 0, size / 100, size / 2, size / 2);
  c.fillStyle = "#fff";
  c.fillRect(-50, -50, 100, 100);
  for (const tree of trees) {
    const { x, z } = tree.position;
    const radius = 3.5 * tree.scaling.y;
    const g = c.createRadialGradient(x, z, 0, x, z, radius);
    g.addColorStop(0, "rgba(9,19,27,.78)");
    g.addColorStop(0.53, "rgba(18,36,48,.49)");
    g.addColorStop(1, "rgba(18,36,48,0)");
    c.fillStyle = g;
    c.fillRect(x - radius, z - radius, radius * 2, radius * 2);
  }
  texture.update();
  return texture;
}
