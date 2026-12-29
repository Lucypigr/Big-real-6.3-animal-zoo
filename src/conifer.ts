// Patchy conifer distribution with fewer saplings in the lower layer.
// No draws from the park RNG: editing the stand cannot move neighbouring trees.
export function stand(x: number, z: number, lower: boolean) {
  const cluster = Math.cos(x * 0.34 + z * 0.17) + Math.sin(z * 0.51 - x * 0.08);
  const key = Math.sin(x * 17.81 + z * 3.74) * 634.951;
  const scatter = key - Math.floor(key);
  return cluster + (scatter - 0.5) * 1.55 > (lower ? 0.72 : -0.14);
}

// One transparent spray painted from the trunk (bottom) to the tip (top).
// The central shaft forks into alternating twigs with overlapping paired needles.
export function spray(ctx: CanvasRenderingContext2D) {
  let state = 59281;
  const rand = () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const stroke = (
    x: number,
    y: number,
    u: number,
    v: number,
    width: number,
    color: string,
  ) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.stroke();
  };
  ctx.lineCap = "round";
  const palette = ["#223d32", "#34513b", "#416648", "#628052", "#82985a"];
  for (let j = 0; j < 30; j++) {
    const t = j / 30,
      x = 256 + 6 * Math.sin(7 * t),
      y = 502 - 451 * t;
    stroke(
      x,
      y,
      256 + 6 * Math.sin(7 * (t + 1 / 30)),
      y - 16,
      2 + 11 * (1 - t),
      "#493928",
    );
    const side = j % 2 ? 1 : -1;
    const l = (0.56 + 0.44 * rand()) * (10 + 195 * (1 - t) ** 0.72);
    const reach = 0.43 + rand() * 0.36;
    const tone = rand() > 0.59 ? 1 : 0;
    for (let k = 0; k < 18; k++) {
      const f = k / 18;
      const u = x + side * f * l;
      const v = y - f * l * reach - 13 * f * f;
      stroke(
        u,
        v,
        u + (side * l) / 18,
        v - (l * reach) / 18 - 1,
        5 - 3 * f,
        "#374834",
      );
      for (const s of [-1, 1]) {
        const length = (10 + rand() * 22) * (1 - 0.51 * f);
        const a = -0.56 + s * (0.54 + rand() * 0.55);
        const dx = side * Math.cos(a) * length,
          dy = Math.sin(a) * length;
        stroke(u, v, u + dx, v + dy, 5.4, palette[tone + Number(f > 0.57)]);
        for (let i = 1; i < 6; i++) {
          const g = i / 6;
          const px = u + dx * g,
            py = v + dy * g;
          const theta = a + (i % 2 ? 0.55 : -0.55);
          stroke(
            px,
            py,
            px + side * Math.cos(theta) * 12,
            py + Math.sin(theta) * 12,
            3 + rand() * 2,
            palette[
              tone + Math.floor(rand() * 2) + Number(f > 0.55) + Number(i === 5)
            ],
          );
        }
      }
    }
  }
}

// One continuous folded sheet per bough. Both LODs share the hinge,
// endpoint, lean and radial spread of each tier.
export function whorls(far: boolean) {
  const positions: number[] = [],
    indices: number[] = [],
    uvs: number[] = [];
  for (let tier = 0; tier < 10; tier++) {
    const n = tier < 6 ? 6 : 5;
    for (let j = 0; j < n; j++) {
      const phase = 5 * tier + 11 * j;
      const a = tier * 2.4 + (j * 2 * Math.PI) / n + 0.12 * Math.sin(phase);
      const h = tier / 9;
      const y = 1.79 + 5.04 * h + 0.17 * Math.cos(phase);
      const length =
        (0.62 + 1.97 * (1 - h) ** 0.86) * (0.9 + 0.14 * Math.cos(phase * 0.8));
      const rise = 0.59 * h - 0.36 + 0.2 * Math.cos(phase * 1.3);
      const width = length * (0.54 + 0.08 * Math.sin(phase * 2));
      const sections = far ? 1 : 3;
      const offset = positions.length / 3;
      for (let k = 0; k <= sections; k++) {
        const t = k / sections;
        for (const side of [-1, 0, 1]) {
          const lateral = width * side;
          const r = length * t;
          positions.push(
            Math.cos(a) * r - Math.sin(a) * lateral,
            y +
              t * rise -
              0.22 * Math.sin(Math.PI * t) +
              lateral * 0.21 * Math.sin(phase + 1) -
              Math.abs(lateral) * (0.54 - 0.14 * h + 0.1 * Math.sin(phase)),
            Math.sin(a) * r + Math.cos(a) * lateral,
          );
          uvs.push((side + 1) / 2, t);
        }
        if (k) {
          for (let edge = 0; edge < 2; edge++) {
            const i = offset + k * 3 + edge;
            indices.push(i - 3, i, i - 2, i - 2, i, i + 1);
          }
        }
      }
    }
  }
  return { positions, indices, uvs };
}
