// Side-on UV atlas in pixels. Both flanks share the same artwork. Reserve
// the strip below the belly for translucent-looking fin rays baked on slate.
export function baitSkin(c: CanvasRenderingContext2D) {
  const band = c.createLinearGradient(0, 43, 0, 162);
  for (const [at, color] of [
    [0, "#102e3a"],
    [0.22, "#375e67"],
    [0.43, "#83a5a8"],
    [0.48, "#c3cdc0"],
    [0.51, "#69828a"],
    [0.6, "#aebbc5"],
    [0.78, "#e1daca"],
    [1, "#b6aa93"],
  ] as const)
    band.addColorStop(at, color);
  c.fillStyle = band;
  c.fillRect(0, 0, 512, 256);
  function stroke(color: string, width: number, ...points: number[]) {
    c.lineWidth = width;
    c.strokeStyle = color;
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 4)
      c.quadraticCurveTo(
        points[i],
        points[i + 1],
        points[i + 2],
        points[i + 3],
      );
    c.stroke();
  }
  // Scale margins and reflected lateral line.
  for (let i = -8; i <= 8; i++)
    for (let j = 0; j < 32; j++) {
      const x = 77 + j * 10 + (i & 1) * 5,
        y = 104 + i * 7;
      const a = 0.12 + 0.11 * Math.cos(i * 7.3 + j * 11.2);
      stroke("rgba(12,42,49," + a + ")", 1.7, x, y - 4, x - 7, y, x, y + 4);
      stroke(
        "rgba(255,245,210," + a + ")",
        1.2,
        x + 1,
        y - 3,
        x - 5,
        y,
        x + 1,
        y + 3,
      );
    }
  for (let i = 0; i < 10; i++) {
    const x = 180 + i * 20;
    stroke("#0d273478", 4, x, 44, x + 13, 58, x + 4, 73 + 6 * Math.sin(i * 8));
  }
  stroke("#e6ebc9a0", 2, 77, 105, 270, 91, 394, 99);
  // Curved margin of the operculum, folded pectoral and jaw.
  stroke("#a4bdb7", 7, 404, 46, 348, 102, 392, 157);
  stroke("#2e424c", 5, 411, 46, 353, 102, 397, 157);
  stroke("#5e3433", 3, 405, 75, 375, 110, 400, 145);
  stroke("#f1e3ce", 4, 411, 83, 393, 111, 405, 145);
  stroke("#263c46", 4, 487, 103, 452, 128, 415, 118);
  stroke("#ddd5bd", 2, 484, 108, 455, 132, 419, 122);
  for (let i = 0; i < 9; i++)
    stroke(
      "#34475488",
      2,
      379,
      112 + i,
      343,
      123 + i,
      303 + 2 * i,
      116 + i * 2,
    );
  for (const [r, color] of [
    [16, "#24353a"],
    [13, "#c9b480"],
    [9, "#151f25"],
    [3, "#effaff"],
  ] as const) {
    c.beginPath();
    c.arc(r === 3 ? 427 : 431, r === 3 ? 85 : 89, r, 0, 2 * Math.PI);
    c.fillStyle = color;
    c.fill();
  }
  c.fillStyle = "#607677";
  c.fillRect(0, 185, 512, 71);
  for (let i = 0; i < 28; i++) {
    const x = 10 + i * 18;
    stroke(i % 3 ? "#354952" : "#97a59a", 7, x, 190, x, 210, x, 254);
  }
}
type RGB = [number, number, number];
export function baitBody(
  start: number,
  indices: number[],
  point: (
    x: number,
    y: number,
    z: number,
    color: RGB,
    shade: number,
    u: number,
    v: number,
  ) => void,
) {
  // The same origin follows the serving from the board to the animal's mouth.
  const stations = [
    [-0.091, 0.005],
    [-0.072, 0.007],
    [-0.05, 0.015],
    [-0.019, 0.025],
    [0.019, 0.031],
    [0.041, 0.032],
    [0.062, 0.029],
    [0.08, 0.023],
    [0.095, 0.013],
    [0.104, 0.002],
  ];
  const n = 12;
  const bend = (u: number) => 0.006 * Math.cos(31 * u);
  const white: RGB = [1, 1, 1];
  for (const [i, [u, r]] of stations.entries()) {
    for (let k = 0; k < n; k++) {
      const a = (k * 2 * Math.PI) / n,
        w = r * Math.sin(a),
        v = Math.cos(a);
      point(
        u,
        0.021 + 0.65 * r * v,
        w + bend(u),
        white,
        0.96 + 0.04 * v,
        (260 + 2100 * u) / 512,
        1 - (104 + 1900 * w) / 256,
      );
      if (i) {
        const j = start + (i - 1) * n + k,
          l = start + (i - 1) * n + ((k + 1) % n);
        indices.push(j, j + n, l, l, j + n, l + n);
      }
    }
  }
  const nose = start + (stations.length - 1) * n;
  for (let j = 1; j < n - 1; j++) indices.push(nose, nose + j, nose + j + 1);
  let next = nose + n;
  // Fans share vertices at the root. The caudal fork has unequal lobes.
  const fin = (x: number, z: number, tips: number[][]) => {
    const root = next++;
    point(x, 0.021, z + bend(x), white, 0.85, 0.5, 0.24);
    for (const [j, [u, w]] of tips.entries()) {
      point(
        u,
        0.017,
        w + bend(u),
        white,
        0.91,
        (j / (tips.length - 1)) * 0.94 + 0.02,
        0.036,
      );
      if (j) indices.push(root, next - 1, next);
      next++;
    }
  };
  fin(-0.075, 0, [
    [-0.104, -0.026],
    [-0.115, -0.029],
    [-0.107, -0.014],
    [-0.098, 0],
    [-0.108, 0.015],
    [-0.113, 0.026],
    [-0.102, 0.024],
  ]);
  fin(0.018, -0.022, [
    [0.009, -0.042],
    [-0.002, -0.043],
    [-0.028, -0.033],
    [-0.043, -0.028],
    [-0.025, -0.017],
  ]);
  fin(-0.006, 0.016, [
    [-0.013, 0.033],
    [-0.022, 0.034],
    [-0.047, 0.022],
    [-0.045, 0.013],
  ]);
}
