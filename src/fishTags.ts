// CSS pixels. The visible disc is smaller than its 44px touch target.
type Point = { id: number; x: number; y: number };
type Box = { left: number; right: number; top: number; bottom: number };
const offsets = [36, 53, 74, 96, 122, 151].flatMap((radius) =>
  Array.from({ length: 12 }, (_, i) => {
    const angle = ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI) / 6;
    return {
      dx: Math.round(radius * Math.sin(angle)),
      dy: -Math.round(radius * Math.cos(angle)),
    };
  }),
);
export function fishTags(
  points: Point[],
  width: number,
  height: number,
  blocked: Box[],
  previous: Map<number, number>,
) {
  const labels: (Point & { angle: number; length: number })[] = [];
  for (const p of points) {
    const prior = previous.get(p.id);
    let chosen = -1;
    // Keep a valid attachment through small movements, then pull back in
    // when there is enough room for a substantially shorter leader.
    const pivot = prior === undefined ? -1 : Math.max(0, prior - 18);
    for (let k = 0; k < offsets.length; k++) {
      const i =
        prior === undefined || k < pivot || k > prior
          ? k
          : k === pivot
            ? prior
            : k - 1;
      const { dx, dy } = offsets[i];
      const x = Math.round(p.x + dx),
        y = Math.round(p.y + dy);
      if (x < 23 || y < 23 || x > width - 23 || y > height - 23) continue;
      if (
        blocked.some(
          (b) =>
            x + 23 > b.left &&
            x - 23 < b.right &&
            y + 23 > b.top &&
            y - 23 < b.bottom,
        )
      )
        continue;
      if (labels.some((l) => Math.abs(l.x - x) < 46 && Math.abs(l.y - y) < 46))
        continue;
      if (points.some((q) => Math.hypot(x - q.x, y - q.y) < 28)) continue;
      chosen = i;
      labels.push({
        id: p.id,
        x,
        y,
        angle: Math.atan2(-dy, -dx),
        length: Math.hypot(dx, dy) - 22,
      });
      break;
    }
    if (chosen >= 0) previous.set(p.id, chosen);
    else previous.delete(p.id);
  }
  return labels;
}
