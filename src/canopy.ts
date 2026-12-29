// Both detail levels share the trunk axis and fork points. The trunk flares
// below ground to intersect sloping land on every side of the root collar.
export function bole(far: boolean) {
  const positions: number[] = [],
    uvs: number[] = [],
    indices: number[] = [];
  const segments = far ? 6 : 12;
  const rings = far
    ? [
        [-0.42, 0.39],
        [0.5, 0.23],
        [4.36, 0.09],
      ]
    : [
        [-0.42, 0.48],
        [0.05, 0.4],
        [0.52, 0.24],
        [1.9, 0.19],
        [3.25, 0.15],
        [4.36, 0.09],
      ];
  for (const [j, [y, width]] of rings.entries()) {
    for (let i = 0; i <= segments; i++) {
      const theta = (Math.PI * 2 * i) / segments;
      const radius =
        width *
        (1 +
          0.06 * Math.sin(theta * 3 + y) +
          (j < 2 ? 0.22 : 0.035) * Math.cos(theta * 5));
      positions.push(radius * Math.cos(theta), y, radius * Math.sin(theta));
      uvs.push(i / segments, y * 0.23);
      if (j && i) {
        const k = positions.length / 3 - 1,
          l = k - segments - 1;
        indices.push(l - 1, l, k, k, k - 1, l - 1);
      }
    }
  }
  return { positions, uvs, indices };
}
export function fork(j: number, d: number) {
  const angle = j * 2.4,
    y = 1.72 + j * 0.21;
  const rise = 1.18 + 0.34 * Math.sin(angle + 0.4);
  return {
    yaw: -angle,
    roll: -Math.atan2(d, rise),
    length: Math.hypot(d, rise),
    x: Math.cos(angle) * d,
    z: Math.sin(angle) * d,
    y,
    rise,
  };
}

// Habitat structures use the same metre scale as the tree meshes above.
export {
  canopyAt,
  canClimb,
  buildCanopy,
  wearCanopy,
  platformHeight,
  postOffset,
  validCanopy,
  changeCanopy,
  type Canopy,
} from "./climbingFrame.ts";
