import { tint, type Pattern } from "./pigment.ts";
import type { Geometry, Mesh } from "@babylonjs/core";
import type { Species } from "./world.ts";

// Vertex coordinates are in the undistorted, local GLB bind pose.
// The colour buffer multiplies the albedo map in linear space.
export function mark(
  species: Species,
  x: number,
  y: number,
  z: number,
  r: number,
  g: number,
  b: number,
) {
  const grain = Math.sin(105 * x + 35 * y - 61 * z) * 0.5 + 0.5;
  const light = (r + g + b) / 3;
  switch (species) {
    case "灣鱷": {
      if (x > 0.88 || y < 0.11) return [r, g, b];
      const bands = Math.sin(19 * x + 1.4 * Math.sin(14 * z) + 5 * y);
      const k = bands > 0.24 ? 0.43 : 1.64 + 0.22 * grain;
      return [r * k * 1.17, g * k, b * k * 0.72];
    }
    case "異齒龍": {
      // Reconstructed colouring only. A muted sail and dappled juvenile flank.
      const k =
        y > 0.67
          ? 0.6 + 0.23 * grain
          : 0.96 + 0.32 * Math.cos(27 * x + 10 * y) * Math.sin(29 * y);
      return [r * k, g * k * 1.08, b * k * 1.19];
    }
    case "白腹海鵰":
    case "黑鳶":
    case "哈斯特鷹": {
      if (y < 0.16 || light < 0.016 || (r > g * 1.9 && g > b * 3.1))
        return [r, g, b];
      const k =
        (species === "白腹海鵰"
          ? Math.min(0.26, light * 0.42)
          : light * (species === "黑鳶" ? 1.25 : 1.05)) *
        (0.83 + grain * 0.31);
      return [k * 1.32, k * 0.84, k * 0.46];
    }
    case "錦鯉":
      return [r * 0.94, g * 0.86 + r * 0.09, b * 0.79 + g * 0.065];
    case "虹鱒":
    case "北極紅點鮭": {
      // Parr marks stay on the flanks and do not repeat on the face or caudal fin.
      if (x < -0.24 || x > 0.17) return [r, g, b];
      const t = Math.sin(63 * x + 0.32 * Math.sin(40 * y));
      const shade = Math.min(1, Math.max(0, 1.6 - 1.8 * t * t - 285 * y * y));
      return [
        r * (0.87 - 0.58 * shade),
        g * (0.98 - 0.58 * shade),
        b * (0.81 - 0.31 * shade),
      ];
    }
  }
}

const variants = new WeakMap<Geometry, Map<number, Geometry>>();
export function coat(mesh: Mesh, species: Species, variant: Pattern) {
  const base = mesh.geometry!;
  const cache = variants.get(base) ?? new Map<number, Geometry>();
  variants.set(base, cache);
  let state = -1;
  return (remaining: number) => {
    const band = remaining <= 0 ? 0 : remaining <= 0.48 ? 1 : 2;
    if (band === state) return;
    const key = variant * 3 + band;
    const previous = mesh.geometry!;
    let next = key ? cache.get(key) : base;
    if (!next || next.isDisposed()) {
      const pos = base.getVerticesData("position")!,
        color = base.getVerticesData("color", true, true)!;
      const channels = color.length / (pos.length / 3),
        weight = band === 1 ? 0.44 : 1;
      if (channels !== 3 && channels !== 4)
        throw Error("育成模型頂點色格式錯誤");
      for (let i = 0, j = 0; i < pos.length; i += 3, j += channels) {
        const c = band
          ? mark(
              species,
              pos[i],
              pos[i + 1],
              pos[i + 2],
              color[j],
              color[j + 1],
              color[j + 2],
            )
          : [color[j], color[j + 1], color[j + 2]];
        const rgb = tint(
          species,
          variant,
          pos[i],
          pos[i + 1],
          pos[i + 2],
          color[j] + weight * (c[0] - color[j]),
          color[j + 1] + weight * (c[1] - color[j + 1]),
          color[j + 2] + weight * (c[2] - color[j + 2]),
        );
        for (let k = 0; k < 3; k++) color[j + k] = Math.min(1, rgb[k]);
      }
      next = base.copy(base.id + "-coat-" + key);
      next.setVerticesData("color", color, false, channels);
      cache.set(key, next);
    }
    if (next !== previous) next.applyToMesh(mesh);
    if (previous !== base && !previous.meshes.length) previous.dispose();
    state = band;
  };
}
