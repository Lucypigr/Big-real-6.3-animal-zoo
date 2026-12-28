// Render settings belong to the device, never to a park save.
export const presets = [
  { name: "平衡", scale: 1.45, filter: 2, shadows: false },
  { name: "高畫質", scale: 1, filter: 4, shadows: true },
  { name: "極致", scale: 0.78, filter: 4, shadows: true },
  { name: "輕量", scale: 2.1, filter: 1, shadows: false },
] as const;
const storageKey = "biosphere.display.quality";
export function initialQuality(width: number) {
  try {
    const name = localStorage.getItem(storageKey);
    const index = presets.findIndex((p) => p.name === name);
    if (index >= 0) return index;
  } catch {}
  return width < 900 ? 0 : 1;
}
export function rememberQuality(index: number) {
  try {
    localStorage.setItem(storageKey, presets[index].name);
    return true;
  } catch {
    return false;
  }
}
