// Source animation windows, in frames at 24 fps. A flight completes inside
// one reserved navigation edge, with both ends on the ground.
export function flightFrame(t: number) {
  const p = Math.max(0, Math.min(1, t));
  if (p < 0.32) return { label: "起飛", frame: 42 + p * 100 };
  if (p < 0.52) return { label: "振翅", frame: 76 + (13 * (p - 0.32)) / 0.2 };
  if (p < 0.68) return { label: "滑翔", frame: 91 + (13 * (p - 0.52)) / 0.16 };
  return { label: "降落", frame: 106 + (40 * (p - 0.68)) / 0.32 };
}
