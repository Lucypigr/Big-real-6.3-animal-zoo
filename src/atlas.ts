// Blender's exported UV space (V flipped). All LODs retain these swatches
// even when distant meshes omit the PBR textures.
export const neutralUV = {
  plumage: [0.006, 0.988],
  equid: [0.015, 0.03],
  fish: [0.985, 0.5],
} as const;

export function neutralSample(
  at: readonly [number, number],
  u: number,
  v: number,
) {
  return Math.abs(u - at[0]) < 0.0001 && Math.abs(v - at[1]) < 0.0001;
}
