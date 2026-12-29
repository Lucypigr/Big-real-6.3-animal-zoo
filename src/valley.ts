import { cloudCover } from "./clouds.ts";
import {
  Color3,
  Mesh,
  SubMesh,
  Scene,
  StandardMaterial,
  VertexData,
  MeshBuilder,
  DynamicTexture,
  Texture,
} from "@babylonjs/core";

// Concentric terrain strips close the horizon at every azimuth. All heights
// are periodic across the seam. This visual seed never advances world.seed.
export function valley(scene: Scene) {
  const positions: number[] = [],
    sectors = Array.from({ length: 8 }, () => [] as number[]),
    colors: number[] = [],
    normals: number[] = [];
  const sides = 256;
  let seed = 2941;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const layers = [
    { r: 44, h: 9, c: [0.17, 0.29, 0.18] },
    { r: 61, h: 18, c: [0.19, 0.29, 0.27] },
    { r: 85, h: 31, c: [0.28, 0.38, 0.42] },
  ];
  for (const [i, layer] of layers.entries()) {
    const base = positions.length / 3;
    for (let j = 0; j <= 7; j++) {
      const t = j / 7;
      for (let k = 0; k < sides; k++) {
        const a = (k * Math.PI * 2) / sides;
        const phase = a + 2.39 * i;
        const ridge =
          0.88 +
          0.28 * Math.sin(phase * 3) +
          0.19 * Math.cos(phase * 7) +
          0.08 * Math.sin(phase * 19) +
          0.047 * Math.sin(phase * 45);
        const r =
          layer.r - 8 + 13 * t + 1.8 * Math.sin(phase * 17) + rand() * 0.61;
        const height =
          -3 + t * (3 + layer.h * ridge) + t * (rand() - 0.5) * 1.45;
        positions.push(r * Math.cos(a), height, r * Math.sin(a));
        const tint = 0.76 + rand() * 0.24 + t * 0.17;
        colors.push(...layer.c.map((v) => v * tint), 1);
        if (j > 0) {
          const u = base + (j - 1) * sides + k,
            v = base + (j - 1) * sides + ((k + 1) % sides);
          sectors[Math.floor((k * sectors.length) / sides)].push(
            u,
            u + sides,
            v,
            v,
            u + sides,
            v + sides,
          );
        }
      }
    }
  }
  const indices = sectors.flat();
  const hills = new Mesh("mist ridges", scene);
  const shape = new VertexData();
  VertexData.ComputeNormals(positions, indices, normals);
  Object.assign(shape, { positions, indices, normals, colors });
  shape.applyToMesh(hills);
  // Keep shared normals across sector seams. Each angular wedge now
  // has independent bounds, culling the ridges behind the camera.
  hills.releaseSubMeshes();
  let first = 0;
  for (const sector of sectors) {
    SubMesh.CreateFromIndices(0, first, sector.length, hills);
    first += sector.length;
  }
  const rock = new StandardMaterial("slate", scene);
  rock.backFaceCulling = false;
  rock.specularColor = Color3.Black();
  rock.emissiveColor = new Color3(0.035, 0.055, 0.064);
  hills.material = rock;
  hills.isPickable = false;
  hills.freezeWorldMatrix();
  const sky = MeshBuilder.CreateSphere(
    "valley sky",
    { diameter: 340, segments: 24, sideOrientation: Mesh.BACKSIDE },
    scene,
  );
  sky.isPickable = false;
  sky.applyFog = false;
  const material = new StandardMaterial("sky gradient", scene);
  const width = 1024,
    height = 512;
  const clouds = cloudCover(width, height);
  const map = new DynamicTexture("sky paint", { width, height }, scene, false);
  map.wrapV = Texture.CLAMP_ADDRESSMODE;
  material.disableLighting = true;
  material.emissiveTexture = map;
  // Babylon adds the constant emissive term to the map. White clips
  // every sky pixel, including the sunset and the overcast palette.
  material.emissiveColor = Color3.Black();
  sky.material = material;
  const paint = (dusk: boolean, wet: boolean, night = false) => {
    const palette = night
      ? ["#071026", "#183154", "#395375"]
      : wet
        ? dusk
          ? ["#5c5d69", "#ba8575", "#d9a98f"]
          : ["#506471", "#9aaeb6", "#d3dddc"]
        : dusk
          ? ["#384e78", "#d27764", "#ffe0ac"]
          : ["#3378aa", "#8dbdd6", "#deebe4"];
    const ctx = map.getContext() as CanvasRenderingContext2D;
    const gradient = ctx.createLinearGradient(0, 0, 0, 266);
    gradient.addColorStop(0, palette[0]);
    gradient.addColorStop(0.76, palette[1]);
    gradient.addColorStop(1, palette[2]);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    const half = ctx.getImageData(0, 0, width, height / 2);
    const shade = night
      ? [29, 43, 68]
      : wet
        ? dusk
          ? [87, 76, 85]
          : [91, 111, 126]
        : dusk
          ? [219, 139, 121]
          : [206, 223, 234];
    const glow = night
      ? [85, 102, 128]
      : dusk
        ? [255, 213, 157]
        : [255, 253, 242];
    for (let i = 0; i < clouds.length; i++) {
      const alpha = clouds[i] / 255;
      if (!alpha) continue;
      const rim =
        Math.max(
          0,
          Math.min(
            1,
            0.58 -
              alpha * 0.4 +
              (clouds[i] - clouds[Math.max(0, i - 3 * width)]) / 140,
          ),
        ) * (wet ? 0.34 : 1);
      const mix = alpha * (wet ? 0.9 : 0.8);
      for (let c = 0; c < 3; c++) {
        const cloud = shade[c] + (glow[c] - shade[c]) * rim;
        half.data[4 * i + c] += (cloud - half.data[4 * i + c]) * mix;
      }
    }
    ctx.putImageData(half, 0, 0);
    // Sphere UV v=0 is the zenith.
    map.update(false);
  };
  paint(false, false);
  return paint;
}
