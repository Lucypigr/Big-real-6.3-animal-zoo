import { TransformNode, type Mesh } from "@babylonjs/core";
import { teaSide } from "./crowd.ts";
import type { World } from "./world.ts";
type Piece = (
  node: TransformNode,
  c: string,
  pos: number[],
  size: number[],
  kind?: string,
) => Mesh;
// Instantiate on demand and reuse on subsequent visits. The parent follows
// modular kiosk rotation and is disposed by the ordinary scenery rebuild.
export function wasteView(root: TransformNode, p: number, piece: Piece, dynamic = false) {
  let bin: TransformNode | undefined, fill: Mesh | undefined;
  const papers: Mesh[] = [];
  return (w: World, visible: boolean) => {
    const d = w.cleaning?.sites[p];
    if (!visible || !d) {
      bin?.setEnabled(false);
      for (const m of papers) m.isVisible = false;
      return;
    }
    const side = -teaSide(w, p);
    if (!bin && d.bin) {
      bin = new TransformNode("sorting bin", root.getScene());
      bin.parent = root;
      bin.position.set(0.92 * side, 0.04, -0.7);
      piece(bin, "233633", [0, 0.055, 0], [0.48, 0.11, 0.43]);
      piece(bin, "187064", [0, 0.39, 0], [0.455, 0.61, 0.4]);
      for (const z of [-0.21, 0.21]) {
        piece(bin, "d4dab1", [0, 0.54, z], [0.46, 0.034, 0.02]);
        piece(bin, "dce2c3", [0, 0.36, z], [0.21, 0.14, 0.018]);
        piece(bin, "297566", [0, 0.36, z * 1.06], [0.129, 0.067, 0.017]);
      }
      piece(bin, "254b41", [0, 0.7, 0], [0.52, 0.1, 0.47]);
      fill = piece(bin, "b88442", [0, 0.74, 0], [0.35, 0.085, 0.27]);
      if(dynamic) for (const part of bin.getChildMeshes()) part.renderingGroupId=1;
    }
    bin?.setEnabled(d.bin);
    if (fill) fill.isVisible = d.sorted >= 4;
    while (papers.length < Math.min(4, d.loose)) {
      const i = papers.length;
      const m = piece(
        root,
        i % 2 ? "fff3c0" : "d58347",
        [side * (0.4 - i * 0.29), 0.145, -0.93 + 0.22 * (i % 2)],
        i % 2 ? [0.23, 0.036, 0.17] : [0.164, 0.243, 0.164],
        i % 2 ? "box" : "cone",
      );
      m.rotation.set(0.14, 0.8 * i, i % 2 ? 0.07 : 1.45);
      if(dynamic) m.renderingGroupId=1;
      papers.push(m);
    }
    papers.forEach((m, i) => (m.isVisible = i < d.loose));
  };
}
