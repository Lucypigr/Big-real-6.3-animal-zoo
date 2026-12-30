import type { Mesh, Scene, Vector3 } from "@babylonjs/core";
import { transitMesh } from "./transitMesh.ts";
import { gate, type World } from "./world.ts";
import { supplied } from "./utilities.ts";

// The existing institute and quarantine share a utility connection and transfer
// point at the gate. Their rooms sit outside the public graph, on either side
// of the existing 4 m loading dock. The landing stops at the boundary.
export function fieldStation(
  scene: Scene,
  dynamic: boolean,
  position: (p: number) => Vector3,
) {
  let building: Mesh | undefined,
    lab: Mesh | undefined,
    isolation: Mesh | undefined;
  function build() {
    const { box, batch, round } = transitMesh(scene, dynamic);
    for (const side of [-1, 1]) {
      const x = side * 4.05;
      const fascia = side === 1 ? "245b5b" : "824132";
      box("655548", x, -0.92, -0.35, 3.76, 2, 3.1);
      for (let i = -6; i <= 6; i++)
        box(
          i % 2 ? "bc996e" : "ad895d",
          x + i * 0.283,
          0.11,
          -0.32,
          0.27,
          0.085,
          2.94,
        );
      box("e6daae", x, 1.15, -0.86, 3.26, 2.12, 1.9);
      for (const j of [-1, 1]) {
        box("563c2d", x + j * 1.63, 1.21, 0.59, 0.14, 2.42, 0.14);
        box("375454", x + j * 1.646, 1.35, -0.91, 0.05, 0.86, 1.36);
        for (let i = -2; i <= 2; i++)
          box("986644", x + j * 1.69, 1.34, -0.93 + i * 0.32, 0.06, 1, 0.052);
      }
      box("664936", x - side * 0.91, 1.07, 0.125, 0.91, 1.87, 0.11);
      box("96bfc0", x - side * 0.91, 1.34, 0.194, 0.63, 0.71, 0.04);
      box("e7bc65", x - side * 0.64, 0.84, 0.214, 0.05, 0.27, 0.05);
      for (let i = 0; i < 3; i++) {
        const dx = x + side * (0.04 + i * 0.54);
        box("344446", dx, 1.35, 0.124, 0.55, 1.04, 0.1);
        box(i === 1 ? "91b3ac" : "628587", dx, 1.35, 0.184, 0.48, 0.94, 0.03);
      }
      box("ac7140", x + side * 0.57, 0.79, 0.22, 1.85, 0.095, 0.29);
      for (let j = 0; j < 3; j++)
        box("855535", x, 1.93 + j * 0.119, 0.137, 3.35, 0.108, 0.13);
      box(fascia, x, 2.37, -0.36, 3.83, 0.16, 3.06).rotation.x = -0.108;
      for (let i = -7; i <= 7; i++)
        box(
          "44665c",
          x + i * 0.247,
          2.47,
          -0.36,
          0.041,
          0.06,
          3.07,
        ).rotation.x = -0.108;
      box("e6b152", x, 2.52, 1.18, 3.83, 0.081, 0.059);
      box(fascia, x, 2.19, 0.68, 1.04, 0.62, 0.108);
      if (side === 1) {
        box("fff4cd", x, 2.2, 0.75, 0.45, 0.119, 0.036);
        box("fff4cd", x, 2.2, 0.75, 0.119, 0.45, 0.036);
      } else {
        for (const i of [-1, 1])
          box(
            "f7de93",
            x + i * 0.139,
            2.2,
            0.75,
            0.249,
            0.31,
            0.035,
          ).rotation.z = i * 0.23;
      }
      for (let i = 0; i < 4; i++)
        box("9e875e", side * (1.49 + i * 0.21), 0.05, 0.765, 0.213, 0.12, 0.71);
      for (let i = -1; i <= 1; i++)
        round("90623c", x + i * 0.25, 0.27, 0.91, 0.18, 0.23);
      for (let i = -1; i <= 1; i++)
        round("59834d", x + i * 0.25, 0.46, 0.91, 0.19, 0.24);
    }
    building = batch("門外研究站與檢疫室");
    building.position.copyFrom(position(gate));
    building.position.z -= 2.72;
    for (const s of [-1, 1]) {
      box(
        s === 1 ? "f0ba58" : "b5ead3",
        4.05 * s,
        1.87,
        0.21,
        1.34,
        0.075,
        0.08,
      );
      const lamp = batch("工作燈");
      lamp.parent = building;
      if (s === 1) isolation = lamp;
      else lab = lamp;
    }
  }
  return (w: World) => {
    if (!w.institute) {
      building?.setEnabled(false);
      return;
    }
    if (!building) build();
    building!.setEnabled(true);
    const power = supplied(w, gate);
    lab!.setEnabled(power);
    isolation!.setEnabled(
      power &&
        ["待檢疫", "檢疫", "待治療", "康復", "可安置"].includes(
          w.institute.current?.phase ?? "",
        ),
    );
  };
}
