import type { Scene, TransformNode, Mesh } from "@babylonjs/core";
import { carried, type Relay } from "./relay.ts";
import type { Keeper } from "./world.ts";
import { cartCapacity } from "./circuit.ts";
import { transitMesh } from "./transitMesh.ts";
export function circuitView(scene: Scene, dynamic: boolean) {
  let body: Mesh | undefined;
  const boxes: Mesh[] = [];
  function build() {
    const { box, round, batch } = transitMesh(scene, dynamic);
    const steel = "325954",
      honey = "c59855";
    box(steel, 0, 0.25, -1.05, 0.85, 0.1, 1.04);
    for (const sign of [-1, 1]) {
      const x = sign * 0.42;
      for (const z of [-1.39, -0.71]) {
        round("252e32", x, 0.185, z, 0.37, 0.092, true);
        round(honey, x + sign * 0.05, 0.185, z, 0.23, 0.038, true);
        round(steel, x + sign * 0.08, 0.185, z, 0.095, 0.042, true);
        box(steel, sign * 0.395, 0.437, z, 0.042, 0.35, 0.042);
      }
      box("387469", sign * 0.395, 0.575, -1.05, 0.052, 0.083, 1.02);
      box(honey, sign * 0.395, 0.388, -1.05, 0.042, 0.056, 1.02);
      box(steel, sign * 0.27, 0.606, -0.42, 0.04, 0.83, 0.04).rotation.x = 0.41;
    }
    round("604434", 0, 0.98, -0.25, 0.075, 0.69, true);
    body = batch("園務巡迴車");
    for (let i = 0; i < cartCapacity; i++) {
      const x = i % 2 ? 0.18 : -0.18,
        y = 0.382 + 0.161 * Math.floor(i / 4),
        z = i % 4 < 2 ? -1.28 : -0.82;
      box(i % 3 ? honey : "c17641", x, y, z, 0.34, 0.15, 0.44);
      box("fad789", x, y + 0.056, z, 0.35, 0.028, 0.45);
      for (const dx of [-0.108, 0.108])
        box(steel, x + dx, y, z, 0.018, 0.155, 0.448);
      const crate = batch("補給箱");
      crate.parent = body;
      boxes.push(crate);
    }
    return body;
  }
  return (
    k: Keeper | null,
    worker?: TransformNode,
    relay?: Relay,
    extraLoad?: number,
  ) => {
    if (
      !worker?.isEnabled() ||
      (extraLoad === undefined &&
        (!k?.cart || (!k.cart.trips && !k.cart.local)))
    ) {
      body?.setEnabled(false);
      return;
    }
    const mesh = body ?? build();
    mesh.setEnabled(true);
    mesh.position.copyFrom(worker.position);
    // Cart geometry extends along -Z, the worker faces +Z. Position the
    // handle 0.61 m forward of the shoulder plane.
    mesh.rotation.y = worker.rotation.y + Math.PI;
    mesh.position.x += 0.36 * Math.sin(worker.rotation.y);
    mesh.position.z += 0.36 * Math.cos(worker.rotation.y);
    const crates =
      extraLoad ?? (k?.cart?.local ? carried(relay) / 5 : (k?.cart?.load ?? 0));
    for (const [i, box] of boxes.entries()) box.setEnabled(i < crates);
  };
}
