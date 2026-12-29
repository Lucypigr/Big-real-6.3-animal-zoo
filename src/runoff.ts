import {
  Mesh,
  VertexData,
  StandardMaterial,
  Color3,
  type Scene,
} from "@babylonjs/core";
import {grates} from "./grates.ts";
import { center, step, soil } from "./terrain.ts";
import { x, z, type World } from "./world.ts";

// A single, non-pickable draw for the low paths. Use the same authoritative
// footprint as pedestrian movement, independent of local rain settings.
export function runoffView(scene: Scene, dynamic = false) {
  const drawGrates=grates(scene,dynamic);
  let sheet: Mesh | undefined,
    prev = "";
  return (w: World) => {
    drawGrates(w);
    const depths=w.drainage?.depth;
    const cells = depths ? Object.keys(depths).map(Number) : w.hazards?.current?.cells;
    if (!cells?.length) {
      sheet?.setEnabled(false);
      prev = "";
      return;
    }
    const key = cells.map((p) => p + "/" + w.land[p].h+(depths?"/"+Math.floor(depths[p]/3):"")).join(",");
    if (prev === key) return;
    prev = key;
    if (!sheet) {
      sheet = new Mesh("storm runoff", scene);
      sheet.isPickable = false;
      if(dynamic) sheet.renderingGroupId=1;
      const m = new StandardMaterial("wet basalt", scene);
      m.diffuseColor = new Color3(0.18, 0.36, 0.42);
      m.specularColor = new Color3(0.85, 0.92, 1);
      m.specularPower = 37;
      m.emissiveColor = new Color3(0.07, 0.14, 0.19);
      m.alpha = 0.69;
      m.backFaceCulling = false;
      sheet.material = m;
    }
    sheet.setEnabled(true);
    sheet.hasVertexAlpha = true;
    const data = new VertexData(),
      positions: number[] = [],
      indices: number[] = [],
      normals: number[] = [],
      colors: number[] = [];
    for (const p of cells) {
      const u = center(x(p)),
        v = center(z(p)),
        h = w.land[p].h * step + 0.058;
      const scale=depths?Math.min(1,.19+.056*Math.floor(depths[p]/3)*3):1;
      const start = positions.length / 3;
      positions.push(u, h, v);
      normals.push(0, 1, 0);
      colors.push(1, 1, 1, 1);
      for (let j = 0; j < 2; j++)
        for (let t = 0; t < 32; t++) {
          const a = (t * Math.PI) / 16;
          const r =
            (1.24 + 0.12 * Math.sin(p + 3 * a) + 0.08 * Math.cos(7 * a + p)) *
            (j ? 1 : 0.76) * scale;
          const X=u+r*Math.cos(a), Z=v+r*Math.sin(a);
          positions.push(X, depths ? soil(w.land,X,Z)+.058 : h, Z);
          normals.push(0.12 * Math.sin(t + p), 1, 0.13 * Math.cos(t - p));
          colors.push(1, 1, 1, j ? 0 : 1);
          const b = start + 1 + t,
            c = start + 1 + ((t + 1) % 32);
          if (!j) indices.push(start, c, b);
          else indices.push(b, c, b + 32, c, c + 32, b + 32);
        }
    }
    data.positions = positions;
    data.indices = indices;
    data.normals = normals;
    data.colors = colors;
    data.applyToMesh(sheet);
  };
}
