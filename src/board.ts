// Append districts in square rings. IDs inside the original park never move.
// A world and its undo/forecast copies can have different bounds concurrently.
export const N = 15;
const chunks = [
  [0, 0],
  [1, 0],
  [0, 1],
  [1, 1],
  [2, 0],
  [2, 1],
  [0, 2],
  [1, 2],
  [2, 2],
];
const index = [0, 1, 4, 2, 3, 5, 6, 7, 8];
type Bounds = { land: readonly unknown[] } | readonly unknown[];
export const count = (b: Bounds) => ("land" in b ? b.land.length : b.length);
export const width = (b: Bounds) =>
  count(b) === 225 ? 15 : count(b) === 900 ? 30 : 45;
export const validSize = (n: number) => n === 225 || n === 900 || n === 2025;
export const x = (p: number) =>
  p < 225 ? p % 15 : (chunks[Math.floor(p / 225)]?.[0] ?? NaN) * 15 + (p % 15);
export const z = (p: number) =>
  p < 225
    ? Math.floor(p / 15)
    : (chunks[Math.floor(p / 225)]?.[1] ?? NaN) * 15 +
      Math.floor((p % 225) / 15);
export function tileAt(i: number, j: number) {
  if (
    !Number.isInteger(i) ||
    !Number.isInteger(j) ||
    i < 0 ||
    j < 0 ||
    i >= 45 ||
    j >= 45
  )
    return -1;
  return (
    index[Math.floor(j / 15) * 3 + Math.floor(i / 15)] * 225 +
    (j % 15) * 15 +
    (i % 15)
  );
}
export const shiftTile = (p: number, i: number, j: number) =>
  tileAt(x(p) + i, z(p) + j);
export const axis = (p: number, q: number) => (x(p) === x(q) ? N : 1);
export const atEdge = (p: number, b?: Bounds) => {
  const n = typeof b === "object" ? width(b) : N;
  return x(p) === 0 || x(p) === n - 1 || z(p) === 0 || z(p) === n - 1;
};
const neighbours = Array.from({ length: 2025 }, (_, p) =>
  [
    shiftTile(p, -1, 0),
    shiftTile(p, 1, 0),
    shiftTile(p, 0, -1),
    shiftTile(p, 0, 1),
  ].filter((n) => n >= 0),
);
const grids = [225, 900, 2025].map((m) =>
  neighbours.slice(0, m).map((row) => row.filter((i) => i < m)),
);
export const allNear = (p: number) => neighbours[p].slice();
export function near(p: number, b?: Bounds) {
  const size = typeof b === "object" ? count(b) : 225;
  return (grids[size === 225 ? 0 : size === 900 ? 1 : 2][p] ?? []).slice();
}
