// A leaf card in the oak prototype, before tree instance transforms.
type Point = { x: number; y: number; z: number };
export type BeamPrint = [number, number, number, number, number, number];
export type Card = [Point, Point, Point];
export function sunprint(
  leaves: HTMLCanvasElement,
  cards: Card[],
  size: number,
) {
  const mask = document.createElement("canvas");
  mask.width = mask.height = size;
  const c = mask.getContext("2d")!;
  return (
    ground: CanvasRenderingContext2D,
    sun: Point,
    trees: readonly { x: number; z: number; scale: number; yaw: number }[],
    beams: readonly BeamPrint[],
  ) => {
    c.clearRect(0, 0, size, size);
    c.save();
    c.setTransform(ground.getTransform());
    c.strokeStyle = "#000";
    c.lineCap = "round";
    const dx = -sun.x / sun.y,
      dz = -sun.z / sun.y;
    // Both park sun positions point towards +X,+Z. Sweep the bottom
    // rectangle to the top along that ray on the local plot plane.
    c.beginPath();
    for (const [x, y, z, w, h, d] of beams) {
      const a = x - w / 2 + (y - h / 2) * dx,
        b = z - d / 2 + (y - h / 2) * dz;
      const u = a + h * dx,
        v = b + h * dz;
      c.moveTo(a, b);
      c.lineTo(a + w, b);
      c.lineTo(u + w, v);
      c.lineTo(u + w, v + d);
      c.lineTo(u, v + d);
      c.lineTo(a, b + d);
      c.closePath();
    }
    c.fill();
    for (const tree of trees) {
      c.save();
      c.translate(tree.x, tree.z);
      c.scale(tree.scale, tree.scale);
      const cos = Math.cos(tree.yaw),
        sin = Math.sin(tree.yaw);
      const project = (p: Point) => [
        cos * p.x + sin * p.z + dx * p.y,
        cos * p.z - sin * p.x + dz * p.y,
      ];
      c.lineWidth = 0.31;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(4.36 * dx, 4.36 * dz);
      c.stroke();
      c.globalAlpha = 0.56;
      for (const card of cards) {
        const [[x, z], [u, v], [a, b]] = card.map(project);
        c.save();
        c.transform(u - x, v - z, a - x, b - z, x, z);
        c.drawImage(leaves, 0, 0, 1, 1);
        c.restore();
      }
      c.restore();
    }
    c.restore();
    // Cap occlusion where crowns overlap. Keep cool ambient light in the shade.
    c.save();
    c.globalCompositeOperation = "source-in";
    c.fillStyle = "#1c3045";
    c.fillRect(0, 0, size, size);
    c.restore();
    ground.save();
    ground.resetTransform();
    ground.globalAlpha = 0.45;
    ground.drawImage(mask, 0, 0);
    ground.restore();
  };
}
