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
    ["e7bf7b", "森 谷 禮 舖", "P A R K    •    G I F T S"],
    ["bcb594", "林 間 驛 站", "W C    •    R E S T"],
    ["b9c485", "林 間 公 廁", "W C    •    W A S H"],
    ["acd5bf", "森 林 診 所", "V E T    •    C L I N I C"],
    ["9abfaa", "緊 急 避 難", "S H E L T E R"],
    ["81c8cd", "清 泉 飲 水", "D R I N K    •    R E F I L L"],
    ["da9356", "山 林 鮮 果", "F R U I T    •    B A R"],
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
  return (root: TransformNode, tea: boolean | "gift" | "lodge" | "公廁" | "飲水站" | "鮮果攤" | "避難處" | "診療站") => {
    const sign = MeshBuilder.CreatePlane(
      "nameboard",
      { width: 2.28, height: 0.57 },
      scene,
    );
    sign.parent = root;
    sign.position.set(0, 2.55, -1.34);
    sign.material = mat(tea==="鮮果攤"?"da9356":tea==="診療站"?"acd5bf":tea==="避難處"?"9abfaa":tea==="公廁"?"b9c485":tea==="飲水站"?"81c8cd":tea === "lodge" ? "bcb594" : tea === "gift" ? "e7bf7b" : tea ? "ada185" : "b6bc9e");
    sign.isPickable = false;
  };
}

// One shared plate atlas for the 15-by-15 park. The ordinal follows the
// traffic panel's row-major order, including when a deck is removed.
export function lookouts(scene: Scene, mat: (hex: string) => StandardMaterial) {
  const surface = mat("fffbed");
  surface.emissiveColor.set(0.08, 0.07, 0.04);
  return (root: TransformNode, ordinal: number) => {
    if (!surface.diffuseTexture) {
      const atlas = new DynamicTexture(
        "lookouts",
        { width: 1024, height: 512 },
        scene,
        true,
      );
      const c = atlas.getContext() as CanvasRenderingContext2D;
      c.textAlign = "center";
      c.font = "bold 23px sans-serif";
      for (let i = 0; i < 225; i++) {
        const u = (i % 16) * 64,
          v = Math.floor(i / 16) * 32;
        c.fillStyle = ["#174a41", "#7e432d", "#275164", "#54452f"][
          Math.floor(i / 2) % 4
        ];
        c.fillRect(u, v, 64, 32);
        c.strokeStyle = "#d8b472";
        c.strokeRect(u + 2.5, v + 2.5, 59, 27);
        c.fillStyle = "#fff1c5";
        c.fillText(String(i + 1).padStart(2, "0"), u + 32, v + 24);
      }
      atlas.update();
      surface.diffuseTexture = atlas;
    }
    const sign = MeshBuilder.CreatePlane(
      "nameboard",
      { width: 1.45, height: 0.725 },
      scene,
    );
    sign.parent = root;
    sign.material = surface;
    sign.isPickable = false;
    sign.position.set(0, 3.4, -1.17);
    sign.metadata = {deck:root.metadata};
    sign.rotation.x = 0.78;
    const uv = sign.getVerticesData("uv")!;
    for (let j = 0; j < uv.length; j += 2) {
      uv[j] = ((ordinal % 16) + (1 + 62 * uv[j]) / 64) / 16;
      uv[j + 1] =
        1 - (Math.floor(ordinal / 16) + (31 - 30 * uv[j + 1]) / 32) / 16;
    }
    sign.setVerticesData("uv", uv);
  };
}
