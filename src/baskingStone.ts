import { Mesh, VertexData, PBRMaterial, type Scene } from "@babylonjs/core";

// Weathered limestone. Keep one vertex buffer and material for the whole bank.
export function baskingStone(scene: Scene, dynamic: boolean) {
  const positions: number[] = [],
    indices: number[] = [],
    colors: number[] = [],
    normals: number[] = [];
  function plate(
    x: number,
    z: number,
    rx: number,
    rz: number,
    h: number,
    tint: number,
    n: number,
    rings: number,
  ) {
    const start = positions.length / 3;
    const vertex = (u: number, y: number, v: number, shade: number) => {
      positions.push(u + x, y, v + z);
      const grain =
        Math.sin(u * 64 + v * 17 + x * 29) * 0.04 +
        Math.sin(v * 19 + u * 9) * 0.06;
      const seam = Math.abs(Math.sin(5 * u + 3 * v + 0.36 * Math.sin(v * 9)));
      const k = tint * shade * (1 + grain + (seam < 0.115 ? 0.34 : 0));
      colors.push(k, k * 0.81, k * 0.59, 1);
    };
    vertex(0, h, 0, 1);
    for (let j = 1; j <= rings; j++) {
      const edge = j === rings,
        lip = j === rings - 1;
      const r = edge ? 1 : lip ? 0.96 : (0.88 * j) / (rings - 2);
      for (let i = 0; i < n; i++) {
        const a = (i * 2 * Math.PI) / n;
        const radius =
          r *
          (1 +
            0.044 * Math.sin(a * 5 + x) +
            0.042 * Math.cos(a * 3 + z) +
            0.023 * Math.sin(a * 13));
        const y = edge
          ? -0.028
          : h * ((lip ? 0.71 : 1) + r * 0.09 * Math.sin(a * 7 + r * 3));
        vertex(
          rx * radius * Math.cos(a),
          y,
          rz * radius * Math.sin(a),
          edge ? 0.31 : lip ? 0.66 : 1,
        );
        const b = start + 1 + (j - 1) * n,
          cur = b + i,
          next = b + ((i + 1) % n);
        if (j === 1) indices.push(start, cur, next);
        else indices.push(cur - n, cur, next, next, next - n, cur - n);
      }
    }
  }
  plate(0, 0, 1.18, 1.04, 0.054, 0.245, 48, 13);
  for (let i = 0; i < 32; i++) {
    const a = (i * 2 * Math.PI) / 32,
      r = 0.095 + 0.073 * Math.sin(i * 49);
    plate(
      (1.22 + .082*Math.sin(i*11)) * Math.cos(a),
      (1.10 + .095*Math.sin(i*7)) * Math.sin(a),
      r,
      0.08 + r * 0.46,
      0.038 + r * 0.43,
      0.18 + 0.11 * Math.cos(i * 4),
      9,
      3,
    );
  }
  const mesh = new Mesh("曬背石灘", scene),
    data = new VertexData();
  VertexData.ComputeNormals(positions, indices, normals);
  Object.assign(data, { positions, colors, indices, normals });
  data.applyToMesh(mesh);
  const mat = new PBRMaterial("岸灘石灰岩", scene);
  mat.metallic = 0;
  mat.roughness = 0.88;
  mesh.material = mat;
  mesh.isPickable = false;
  if (dynamic) mesh.renderingGroupId = 1;
  return mesh;
}
