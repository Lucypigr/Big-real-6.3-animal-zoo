import {
  Color3,
  Mesh,
  StandardMaterial,
  VertexData,
  Constants,
  type Scene,
} from "@babylonjs/core";
import { soil, pitch, center } from "./terrain.ts";
import { x, z, type World, type Tool } from "./world.ts";
import {door,venue} from "./expansion.ts";
import { bearing } from "./siteGrid.ts";
import { naturalTree } from "./woodland.ts";

export function siteGrid(scene: Scene) {
  let turn=0,deep=false;
  let owner: World | undefined,
    active: Tool | undefined,
    selected = -1;
  let worker: Worker | undefined,
    mesh: Mesh | undefined,
    flags: number[] = [];
  const clear = () => {
    worker?.terminate();
    worker = undefined;
    mesh?.dispose(false, true);
    mesh = undefined;
    selected = -1;
    owner = undefined;
    active = undefined;
    flags = [];
  };
  function draw() {
    if (!owner) return;
    const w = owner;
    const positions: number[] = [],
      indices: number[] = [],
      colors: number[] = [];
    const vertex = (u: number, v: number, rgb: number[], alpha: number) => {
      positions.push(u, soil(w.land, u, v) + 0.049, v);
      colors.push(...rgb, alpha);
    };
    for (let p = 0; p < w.land.length; p++) {
      const cx = center(x(p)),
        cz = center(z(p)),
        c = w.land[p],
        focus = p === selected || (selected>=0&&active&&venue(active)&&deep&&door(selected,(turn+2)%4)===p);
      const tint = selected>=0&&active&&venue(active)&&door(selected,turn)===p?[.16,.85,1]:focus
        ? [1, 0.9, 0.22]
        : flags[p] === 1
          ? [1, 0.29, 0.18]
          : flags[p] === 2
            ? [1, 0.69, 0.17]
            : flags[p] === 0
              ? [0.35, 1, 0.72]
              : c.type !== "草地"
                ? [0.52, 0.76, 1]
                : naturalTree(w, p)
                  ? [1, 0.79, 0.41]
                  : [0.93, 0.98, 0.88];
      const edge = pitch / 2 - 0.015,
        inside = edge - (focus ? 0.17 : 0.065);
      // Match the four terrain subdivisions, including the 75 cm ramp shoulders.
      for (const axis of [0, 1])
        for (const sign of [-1, 1]) {
          let last = positions.length / 3;
          for (const along of [-edge, -0.75, 0, 0.75, edge]) {
            for (const d of [inside, edge]) {
              vertex(
                cx + (axis ? along : sign * d),
                cz + (axis ? sign * d : along),
                tint,
                focus ? 0.98 : flags[p] === 1 ? 0.48 : 0.68,
              );
            }
            if (along !== -edge) {
              indices.push(
                last,
                last + 1,
                last + 2,
                last + 1,
                last + 2,
                last + 3,
              );
              last += 2;
            }
          }
        }
      if (focus && active) {
        const axis = bearing(w, p, active);
        if (axis) {
          const k = positions.length / 3;
          for (const [a, b] of [
            [-1.2, -0.1],
            [-1.2, 0.1],
            [1.2, -0.1],
            [1.2, 0.1],
          ])
            vertex(
              cx + (axis === "東西向" ? a : b),
              cz + (axis === "東西向" ? b : a),
              tint,
              0.93,
            );
          indices.push(k, k + 1, k + 2, k + 1, k + 2, k + 3);
        }
      }
    }
    mesh?.dispose(false, true);
    mesh = new Mesh("construction grid", scene);
    const mat = new StandardMaterial("grid ink", scene);
    Object.assign(new VertexData(), { positions, indices, colors }).applyToMesh(
      mesh,
    );
    mat.disableLighting = true;
    mat.emissiveColor = Color3.White();
    mat.backFaceCulling = false;
    mat.depthFunction = Constants.ALWAYS;
    mat.disableDepthWrite = true;
    mesh.material = mat;
    mesh.hasVertexAlpha = true;
    mesh.isPickable = false;
    mesh.renderingGroupId = 1;
  }
  return {
    clear,
    select(p: number) {
      const repeat = p === selected;
      selected = p;
      draw();
      return repeat;
    },
    show(w?: World, t?: Tool,direction=0,double=false) {
      turn=direction;deep=double;
      if (owner === w && active === t) return;
      clear();
      if (!w) return;
      owner = w;
      active = t;
      draw();
      if (!t) return;
      // The main thread still rechecks the live tile before committing.
      try {
        const task = (worker = new Worker(
          new URL(
            "./forecast.worker.js" + new URL(import.meta.url).search,
            import.meta.url,
          ),
          { type: "module" },
        ));
        task.onmessage = ({ data }) => {
          if (task !== worker) return;
          task.terminate();
          worker = undefined;
          if (Array.isArray(data) && data.length === w.land.length) {
            flags = data;
            draw();
          }
        };
        task.onerror = () => task.terminate();
        task.postMessage({ kind: "grid", world: w, tool: t,turn,deep });
      } catch {
        worker?.terminate();
      }
    },
  };
}
