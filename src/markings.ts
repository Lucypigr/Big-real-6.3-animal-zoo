import { spawning, type Display } from "./nuptial.ts";
import raptors from "./raptors.json" with { type: "json" };
import { isSalmonid } from "./school.ts";
import { tint, type Pattern } from "./pigment.ts";
import { Geometry, VertexBuffer, type Mesh } from "@babylonjs/core";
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
  u = 0,
  v = 0,
) {
  const grain = Math.sin(105 * x + 35 * y - 61 * z) * 0.5 + 0.5;
  const light = (r + g + b) / 3;
  if (isSalmonid(species)) {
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
      // Blender flips V on export. The distal ends of individual vanes
      // occupy the upper edge of the right atlas panel at all three LODs.
      const tip = u > 0.501 ? Math.max(0, 1 - v * 5) : 0;
      const fleck =
        tip *
        tip *
        (0.56 + 0.44 * grain) *
        (species === "黑鳶" ? 0.21 : species === "白腹海鵰" ? 0.14 : 0.095);
      return [
        k * 1.32 + fleck,
        k * 0.84 + fleck * 0.78,
        k * 0.46 + fleck * 0.44,
      ];
    }
    case "普氏野馬":
      return [r * 1.11, g * 1.19, b * 1.38];
    case "錦鯉":
      return [r * 0.94, g * 0.86 + r * 0.09, b * 0.79 + g * 0.065];
  }
}

// The asset container owns the rig for the lifetime of this scene. Borrow
// immutable vertex streams with separate descriptors. Babylon rebinds morph
// targets when applying the geometry, and owns each GPU index buffer.
function paintedSurface(base: Geometry, key: number, rgba: Uint16Array) {
  const geometry = new Geometry(base.id + "-coat-" + key, base.getScene());
  const engine = base.getEngine();
  geometry.setIndices(base.getIndices()!);
  for (const kind of base.getVerticesDataKinds()) {
    if (
      kind === "color" ||
      /^(position|normal|tangent|uv2?_|color)\d+$/.test(kind)
    )
      continue;
    const v = base.getVertexBuffer(kind)!;
    geometry.setVerticesBuffer(
      new VertexBuffer(engine, v.getWrapperBuffer(), kind, {
        useBytes: true,
        stride: v.byteStride,
        offset: v.byteOffset,
        size: v.getSize(),
        type: v.type,
        normalized: v.normalized,
        takeBufferOwnership: false,
      }),
      base.getTotalVertices(),
    );
  }
  geometry.setVerticesBuffer(
    new VertexBuffer(engine, rgba, "color", {
      size: 4,
      stride: 4,
      type: VertexBuffer.UNSIGNED_SHORT,
      normalized: true,
    }),
  );
  return geometry;
}

const variants = new WeakMap<Geometry, Map<number, Geometry>>();
export function coat(mesh: Mesh, species: Species, variant: Pattern) {
  const base = mesh.geometry!;
  const cache = variants.get(base) ?? new Map<number, Geometry>();
  variants.set(base, cache);
  let state = -1;
  return (remaining: number, display: Display = 0) => {
    const band = remaining <= 0 ? 0 : remaining <= 0.48 ? 1 : 2;
    const role = !band && isSalmonid(species) ? display : 0;
    const key = variant * 3 + band + 9 * role;
    if (key === state) return;
    const previous = mesh.geometry!;
    let next = key ? cache.get(key) : base;
    if (!next || next.isDisposed()) {
      const pos = base.getVerticesData("position")!,
        color = base.getVerticesData("color")!,
        uv = species in raptors ? base.getVerticesData("uv") : null;
      const channels = color.length / (pos.length / 3),
        weight = band === 1 ? 0.44 : 1;
      if (channels !== 3 && channels !== 4)
        throw Error("育成模型頂點色格式錯誤");
      // Always RGBA for WebGPU format alignment, even for the RGB far LOD.
      const rgba = new Uint16Array((pos.length / 3) * 4);
      for (let i = 0, j = 0; i < pos.length; i += 3, j += channels) {
        // The neutral atlas swatch includes eyes, bill and talons.
        // Neither age nor inherited feather variants should tint them.
        const u = uv?.[(i / 3) * 2] ?? 0,
          v = uv?.[(i / 3) * 2 + 1] ?? 0;
        const bare =
          Math.abs(u - 0.006) < 0.0001 && Math.abs(v - 0.988) < 0.0001;
        const c =
          band && !bare
            ? mark(
                species,
                pos[i],
                pos[i + 1],
                pos[i + 2],
                color[j],
                color[j + 1],
                color[j + 2],
                u,
                v,
              )
            : [color[j], color[j + 1], color[j + 2]];
        const rgb = bare
          ? c
          : tint(
              species,
              variant,
              pos[i],
              pos[i + 1],
              pos[i + 2],
              color[j] + weight * (c[0] - color[j]),
              color[j + 1] + weight * (c[1] - color[j + 1]),
              color[j + 2] + weight * (c[2] - color[j + 2]),
            );
        if (role && isSalmonid(species))
          spawning(species, pos[i], pos[i + 1], rgb, role);
        const dest = (i / 3) * 4;
        for (let k = 0; k < 3; k++)
          rgba[dest + k] = Math.round(65535 * Math.min(1, Math.max(0, rgb[k])));
        rgba[dest + 3] =
          channels === 4 ? Math.round(color[j + 3] * 65535) : 65535;
      }
      next = paintedSurface(base, key, rgba);
      cache.set(key, next);
    }
    if (next !== previous) next.applyToMesh(mesh);
    if (previous !== base && !previous.meshes.length) previous.dispose();
    state = key;
  };
}
