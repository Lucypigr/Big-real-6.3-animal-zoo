import {
  Mesh,
  MeshBuilder as M,
  Color3,
  StandardMaterial,
  VertexBuffer,
  type Scene,
} from "@babylonjs/core";
export function transitMesh(scene: Scene, dynamic: boolean) {
  let paint: StandardMaterial | undefined;
  const pieces: Mesh[] = [];
  function tint(m: Mesh, c: string, x: number, y: number, z: number) {
    const rgb = Color3.FromHexString("#" + c);
    m.position.set(x, y, z);
    const colors = [];
    for (let i = 0; i < m.getTotalVertices(); i++)
      colors.push(rgb.r, rgb.g, rgb.b, 1);
    m.setVerticesData(VertexBuffer.ColorKind, colors);
    pieces.push(m);
    return m;
  }
  function box(
    c: string,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
  ) {
    return tint(
      M.CreateBox("panel", { width, height, depth }, scene),
      c,
      x,
      y,
      z,
    );
  }
  function round(
    c: string,
    x: number,
    y: number,
    z: number,
    diameter: number,
    height: number,
    side = false,
  ) {
    const m = tint(
      M.CreateCylinder("tube", { diameter, height, tessellation: 18 }, scene),
      c,
      x,
      y,
      z,
    );
    if (side) m.rotation.z = Math.PI / 2;
    return m;
  }
  function batch(name: string) {
    const mesh = Mesh.MergeMeshes(pieces, true)!;
    pieces.length = 0;
    mesh.name = name;
    paint ??= new StandardMaterial("brushed enamel", scene);
    paint.specularColor.set(0.12, 0.12, 0.1);
    mesh.material = paint;
    mesh.isPickable = false;
    if (dynamic) mesh.renderingGroupId = 1;
    return mesh;
  }
  return { box, round, batch };
}
