import { ease } from "./motion.ts";

// One dynamic position buffer per feeding fish. The shared unit hull has
// outward normals supplied by Babylon and faces forward along local -X.
const count = 12;
export function pelletBatch(unit: ArrayLike<number>, faces: ArrayLike<number>) {
  const positions = new Float32Array(count * unit.length);
  const indices: number[] = [];
  for (let i = 0; i < count; i++)
    for (let j = 0; j < faces.length; j++)
      indices.push(faces[j] + (i * unit.length) / 3);
  function update(elapsed: number) {
    for (let i = 0; i < count; i++) {
      const angle = 2.4 * i;
      const bite = 10 + i * 1.35;
      const drift = 1 - ease((elapsed - bite + 6) / 6);
      const radius = (0.005 + 0.0008 * (i % 3)) * (1 - ease(elapsed - bite));
      const x = -radius - drift * (0.024 + i * 0.009);
      const y = 0.004 * drift * Math.sin(angle + elapsed * 0.68);
      const z = drift * (0.026 + 0.004 * i) * Math.sin(angle);
      for (let j = 0; j < unit.length; j += 3) {
        const k = i * unit.length + j;
        positions[k] = x + unit[j] * radius;
        positions[k + 1] = y + unit[j + 1] * radius * 0.85;
        positions[k + 2] = z + unit[j + 2] * radius;
      }
    }
    return positions;
  }
  return { positions: update(0), indices, update };
}
