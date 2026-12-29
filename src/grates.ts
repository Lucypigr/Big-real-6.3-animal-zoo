import {
  Mesh,
  VertexData,
  StandardMaterial,
  Color3,
  type Scene,
} from "@babylonjs/core";
import { center, step } from "./terrain.ts";
import { x, z, type World } from "./world.ts";
import { capacity, jam } from "./drainage.ts";
// Small flush castings kept inside the flat centre of each path ramp.
// One vertex-coloured batch, rebuilt only for location or status changes.
export function grates(scene: Scene, dynamic = false) {
  let mesh: Mesh | undefined,
    old = "";
  return (w: World) => {
    const d = w.drainage;
    if (!d) {
      mesh?.setEnabled(false);
      old = "";
      return;
    }
    const parts = Object.entries(d.inlets);
    const key = parts
      .map(
        ([k, g]) =>
          k + ":" + w.land[+k].h + ":" + Number(g.pump) + ":" + capacity(w, +k),
      )
      .join("/");
    if (old === key) return;
    old = key;
    if (!parts.length) {
      mesh?.setEnabled(false);
      return;
    }
    if (!mesh) {
      mesh = new Mesh("drain casings", scene);
      mesh.isPickable = false;
      if (dynamic) mesh.renderingGroupId = 1;
      const mat = new StandardMaterial("galvanised steel", scene);
      mat.specularColor = new Color3(0.33, 0.36, 0.37);
      mat.specularPower = 44;
      mat.backFaceCulling = false;
      mesh.material = mat;
      mesh.receiveShadows = true;
    }
    mesh.setEnabled(true);
    const v = new VertexData(),
      positions: number[] = [],
      colors: number[] = [],
      indices: number[] = [],
      normals: number[] = [];
    for (const [k, g] of parts) {
      const a = center(x(+k)),
        b = w.land[+k].h * step,
        c = center(z(+k));
      function plate(
        u: number,
        y: number,
        r: number,
        width: number,
        length: number,
        tone: string,
      ) {
        const offset = positions.length / 3,
          col = Color3.FromHexString("#" + tone);
        for (const [i, j] of [
          [-1, -1],
          [-1, 1],
          [1, 1],
          [1, -1],
        ]) {
          positions.push(
            a + u + (i * width) / 2,
            b + y,
            c + r + (j * length) / 2,
          );
          colors.push(col.r, col.g, col.b, 1);
          normals.push(0, 1, 0);
        }
        indices.push(
          offset,
          offset + 1,
          offset + 2,
          offset,
          offset + 2,
          offset + 3,
        );
      }
      plate(0, 0.069, 0, 1.43, 0.92, "31423f");
      plate(0, 0.073, 0, 1.36, 0.85, "899189");
      plate(0, 0.076, 0, 1.2, 0.67, "121e20");
      for (let j = -4; j <= 4; j++)
        plate(j * 0.129, 0.081, 0, 0.049, 0.71, "64746f");
      plate(0, 0.084, 0, 1.27, 0.064, "879691");
      for (const u of [-0.63, 0.63])
        for (const t of [-0.36, 0.36])
          plate(u, 0.087, t, 0.048, 0.049, "394944");
      if (g.pump || g.used === jam) {
        plate(0, 0.09, 0, 0.52, 0.32, "1c302a");
        plate(
          0,
          0.096,
          0,
          0.46,
          0.26,
          g.used === jam ? "c15330" : capacity(w, +k) > 5 ? "208671" : "b9892e",
        );
        for (const i of [-1, 0, 1])
          plate(0.113 * i, 0.104, 0, 0.044, 0.12, "ffdfa3");
      }
    }
    Object.assign(v, { positions, indices, normals, colors });
    v.applyToMesh(mesh);
  };
}
