import {
  DynamicTexture,
  MeshBuilder,
  type Scene,
  type StandardMaterial,
  type TransformNode,
} from "@babylonjs/core";
export function finishes(scene: Scene, mat: (hex: string) => StandardMaterial) {
  let seed = 731;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const fabric = (
    name: string,
    w: number,
    h: number,
    paint: (c: CanvasRenderingContext2D) => void,
  ) => {
    const t = new DynamicTexture(name, { width: w, height: h }, scene, true);
    paint(t.getContext() as CanvasRenderingContext2D);
    t.update();
    return t;
  };
  const timber = fabric("cedar", 256, 256, (c) => {
    c.fillStyle = "#f4e9db";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 400; i++) {
      c.beginPath();
      const at = rand() * 256;
      c.moveTo(0, at);
      c.bezierCurveTo(70, at + rand() * 14, 170, at - rand() * 11, 256, at);
      c.strokeStyle = "rgba(71,39,20," + rand() * 0.19 + ")";
      c.lineWidth = 0.4 + rand() * 0.9;
      c.stroke();
    }
  });
  for (const color of [
    "694630",
    "875b3d",
    "966944",
    "68482d",
    "795238",
    "554538",
  ])
    mat(color).diffuseTexture = timber;
  for (const [code, title, sub] of [
    ["b6bc9e", "霧 溪 谷", "M I S T   V A L L E Y"],
    ["ada185", "溪 畔 茶 屋", "T E A    •    $ 1 2"],
  ]) {
    mat(code).diffuseTexture = fabric(title, 1024, 256, (c) => {
      c.fillStyle = "#193c35";
      c.fillRect(0, 0, 1024, 256);
      c.strokeStyle = "#e4c287";
      c.lineWidth = 5;
      c.strokeRect(10, 10, 1004, 236);
      c.textAlign = "center";
      c.fillStyle = "#ffe8b8";
      c.font = "bold 106px serif";
      c.fillText(title, 512, 140);
      c.font = "38px serif";
      c.fillText(sub, 512, 210);
      for (const side of [-1, 1]) {
        c.save();
        c.translate(512 + side * 370, 167);
        c.scale(side, 1);
        c.beginPath();
        c.moveTo(0, 16);
        c.quadraticCurveTo(0, -45, 42, -102);
        c.stroke();
        for (let j = 0; j < 4; j++) {
          c.beginPath();
          c.ellipse(
            (j % 2 ? 28 : -12) + j * 6,
            -j * 23,
            28,
            10,
            j % 2 ? -0.53 : 0.57,
            0,
            Math.PI * 2,
          );
          c.fill();
        }
        c.restore();
      }
    });
  }
  return (root: TransformNode, tea: boolean) => {
    const sign = MeshBuilder.CreatePlane(
      "nameboard",
      { width: 2.28, height: 0.57 },
      scene,
    );
    sign.parent = root;
    sign.position.set(0, 2.55, -1.34);
    sign.material = mat(tea ? "ada185" : "b6bc9e");
    sign.isPickable = false;
  };
}
