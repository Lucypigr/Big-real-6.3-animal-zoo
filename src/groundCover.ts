import {
  Color3,
  Texture,
  type Scene,
  type StandardMaterial,
} from "@babylonjs/core";

// Terrain uses a 15 metre base UV repeat. Keep the second UV set for
// canopy occlusion and let the two photogrammetry scans use their own scale.
export function groundCover(
  scene: Scene,
  turf: StandardMaterial,
  path: StandardMaterial,
) {
  const surfaces = [
    {
      material: turf,
      file: "grass_ground",
      repeat: 15 / 2.51,
      tone: new Color3(0.88, 1.23, 0.68),
      relief: 0.47,
    },
    {
      material: path,
      file: "grassy_cobblestone",
      repeat: 15 / 2,
      tone: new Color3(1.33, 1.28, 1.17),
      relief: 0.69,
    },
  ];
  function load(file: string, repeat: number) {
    const texture = new Texture("./" + file + ".jpg", scene);
    texture.uScale = texture.vScale = repeat;
    return texture;
  }
  for (const { material, file, repeat, tone } of surfaces) {
    material.diffuseTexture = load(file, repeat);
    material.diffuseColor = tone;
    material.specularColor = new Color3(0.022, 0.021, 0.019);
    material.invertNormalMapY = true;
  }
  return (detailed: boolean, filter: number) => {
    for (const { material, file, repeat, relief } of surfaces) {
      material.diffuseTexture!.anisotropicFilteringLevel = filter;
      if (!detailed) {
        const bump = material.bumpTexture;
        material.bumpTexture = null;
        bump?.dispose();
      } else {
        const bump = (material.bumpTexture ??= load(file + "-n", repeat));
        bump.level = relief;
        bump.anisotropicFilteringLevel = filter;
      }
    }
  };
}
