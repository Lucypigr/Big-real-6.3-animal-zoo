import {fieldStation} from "./fieldStation.ts";
import { width as sideOf, shiftTile as moveBy, tileAt } from "./board.ts";
import { autumnLeaves } from "./leafView.ts";
import { Snowpack } from "./snowpack.ts";
import { shoreBite, needsShoreBite } from "./shoreBite.ts";
import { crocodilian, crocodileScale } from "./fauna.ts";
import { podCare } from "./podCare.ts";
import {ventralBite,ventralPhase} from "./ventral.ts";
import {courierSpeed} from "./courier.ts";
import {felineReach,felineContact,traySupport} from "./felineMeal.ts";
declare const __RIG_URLS__: Readonly<Record<string, string>>;
import { foxCare } from "./foxCare.ts";
import {heatAt,fanRate} from "./earCooling.ts";
import {bindTransfer} from "./elephantDrink.ts";
import {bindCervical} from "./cervical.ts";
import {bindEars} from "./earMotion.ts";
import {equipment,escortPace,handover} from "./escortVehicle.ts";
import { moult } from "./moult.ts";
import { undergrowth } from "./shrubMesh.ts";
import { sampleTree, naturalTree } from "./woodland.ts";
import {sluiceDisplay} from "./sluiceView.ts";
import {rescueTicks} from "./staffSkill.ts";
import {openBreach,rescueFlight} from "./safety.ts";
import {isFelid,felineModels} from "./felids.ts";
import {predatorPair} from "./mixing.ts";
import { clinicDisplay } from "./clinicView.ts";
import {climbPose,crossingTurn} from "./climb.ts";
import {isPrimate} from "./primates.ts";
import {depotView} from "./depotView.ts";
import {canopy,sway} from "./phenology.ts";
import {amenityDisplay}from "./amenityView.ts";
import {sheltered} from "./shelter.ts";
import {shelterDisplay} from "./shelterView.ts";
import {boatView} from "./boatView.ts";
import {balloonView} from "./balloonView.ts";
import {timberSpan,underDeck,deckRise} from "./bridgeView.ts";
import { staffMark } from "./staffRoad.ts";
import { unloadTicks, sweepTicks } from "./staffSkill.ts";
import {circuitView} from "./circuitView.ts";
import { isDromaeosaur } from "./dromaeosaurs.ts";
import { innDisplay } from "./innView.ts";
import { giftDisplay, giftVendor } from "./giftView.ts";
import { travelPhase } from "./drive.ts";
import { isHadrosaur, billApproach } from "./hadrosaurs.ts";
import { isAnkylosaur } from "./ankylosaurs.ts";
import { isStegosaur } from "./stegosaurs.ts";
import { isBeakedGrazer } from "./ceratopsians.ts";
import {treetopDisplay} from "./treetopView.ts";
import {underBridge,deckX} from "./treetop.ts";
import {canopyDisplay} from "./canopyView.ts";
import { enrichmentView } from "./enrichmentView.ts";
import { playAction, playTime } from "./enrichment.ts";

import { wasteView } from "./cleaningView.ts";
import { workTime } from "./personnel.ts";
import { isTerrapin } from "./terrapins.ts";
import { isPterosaur } from "./pterosaurs.ts";
import { cableView,cableYaw } from "./cableView.ts";
import {runoffView} from "./runoff.ts";
import { teaHouse } from "./teaHouse.ts";
import type { House } from "./workshop.ts";
import { isCetacean } from "./cetaceans.ts";
import { isAirBreather, pelagic, surfaceTicks } from "./ichthyosaurs.ts";
import { lodge } from "./lodge.ts";
import { skyAt } from "./climate.ts";
import { shuttleView } from "./shuttleView.ts";
import { slowTransit } from "./climate.ts";
import { benthic, isBenthos } from "./catsharks.ts";
import { rigContract, verifyClips, reelFrame } from "./fauna.ts";
import { foxSize, isDenMammal, burrows } from "./foxes.ts";
import {
  synapsid,
  isPermian,
  fossilAsset,
  fossilSize,
} from "./permian.ts";
import { isSauropod, sauropodModels } from "./sauropods.ts";
import { isElephant } from "./elephants.ts";
import { trunkPose } from "./feeding.ts";
import { traySlot } from "./provisions.ts";
import { isBovid } from "./bovids.ts";
import { isGrazer, isCervid, deerSize } from "./equids.ts";
import { guideAngle, type Shot } from "./documentary.ts";
import { displays } from "./nuptial.ts";
import { alertable, disturbance } from "./journal.ts";
import { alertPose, vigilance } from "./startle.ts";
import { recovery, recoverPose } from "./recovery.ts";
import { baitSkin } from "./bait.ts";
import { trayClearance } from "./trayClearance.ts";
import { development } from "./allometry.ts";
import { spray, stand, whorls } from "./conifer.ts";
import { caregiver, sex } from "./family.ts";
import { pelletBatch } from "./surfaceFeed.ts";
import { RigPool } from "./rigPool.ts";
import { sunprint, type BeamPrint, type Card } from "./sunprint.ts";
import { groundShadow } from "./groundShadow.ts";
import { littoral } from "./littoral.ts";
import { animalLight, portraitLens } from "./lens.ts";
import { overview } from "./overview.ts";
import {
  counterPose,
  audience,
  notice,
  followGaze,
  familyGaze,
  peerGaze,
} from "./attention.ts";
import { peckReach, peckRig, stance, sipRig, shoreStance } from "./peck.ts";
import { closure, settleBird, eyelids } from "./repose.ts";
import { deckScope } from "./deckScope.ts";
import { tread } from "./tread.ts";
import { pattern } from "./pigment.ts";
import {
  portrait,
  contactOrbit,
  headAnchor,
  portraitFov,
  trackingRadius,
  flightRadius,
  membraneFit,
} from "./portrait.ts";
import {
  waterSheet,
  contactPulse,
  bowWave,
  wakeVertices,
  wakeIndices,
  wetProgress,
} from "./wake.ts";
import { flank } from "./motion.ts";
import { grain as mineralGrain, grainUV } from "./grain.ts";
import { meadow } from "./meadow.ts";
import { habitats, margins } from "./habitat.ts";
import { initialWalk, teaSide } from "./crowd.ts";
import { pavilion } from "./pavilion.ts";
import { groundCover } from "./groundCover.ts";
import { coast, contour } from "./coast.ts";
import { coat } from "./markings.ts";
import { visibleGrowth as growth, proportions, seniorAt } from "./growth.ts";
import { wingStroke } from "./wingStroke.ts";
import { flightSegment, practiceStroke, flightFrame, flightArc, altitude, held, pace } from "./flight.ts";
import { pairCamera, shoal } from "./observe.ts";
import { blocks, visibility, blocksSight } from "./visibility.ts";
import { restTicks } from "./encounters.ts";
import { initialQuality, presets } from "./quality.ts";
import { banks, inlet, projectBank, schoolBed, bankOptics } from "./bank.ts";
import { forestShade, shadeUV, understory } from "./understory.ts";
import {
  angleDelta,
  restoreMotion,
  steering,
  ease,
  waterDepth,
  trayRise,
} from "./motion.ts";
import { contactRig, type Supports, poseRig, transferPose, type Blend } from "./plant.ts";
import {
  terraceStance,
  terraceNeck,
  biteStance,
  bitePose,
  aimHead,
  surfaceBite,
} from "./feeding.ts";
import { trayMenus, plantDiet, feedFor, approachingTray, type Feed } from "./trayMenu.ts";
import { mouthful, provisions, mixedProvisions } from "./provisions.ts";
import { bole, fork } from "./canopy.ts";
import {
  forestHeight,
  forestFloor,
  terrain,
  pitch as cellPitch,
  center,
  step,
  grade,
  soil as soilHeight,
} from "./terrain.ts";
import { marsh } from "./marsh.ts";
import { gravel, wind } from "./pond.ts";
import { level, pedestrianLevel, ownMorphs, type Level } from "./detail.ts";
import { finishes, lookouts } from "./finishes.ts";
import { visitors } from "./visitor.ts";
import { bindTouch } from "./touch.ts";
import { valley } from "./valley.ts";
import { staticScenery, softwareWebGL } from "./scenery.ts";
import {
  VertexData,
  FresnelParameters,
  DynamicTexture,
  Engine,
  WebGPUEngine,
  Scene,
  ArcRotateCamera,
  Vector3 as V,
  Color3 as C,
  Color4,
  CubeTexture,
  MeshBuilder as M,
  StandardMaterial,
  DirectionalLight,
  HemisphericLight,
  ShadowGenerator,
  Mesh,
  TransformNode,
  Texture,
  LoadAssetContainerAsync,
  Matrix,
  Quaternion,
} from "@babylonjs/core";
import "@babylonjs/loaders/glTF";
import {
  keeperSpeed,
  keeperPace,
  catalog,
  near,
  N,
  x,
  z,
  type World,
} from "./world.ts";
const axis = center;
const at = (p: number, h = 0) => new V(axis(x(p)), h, axis(z(p)));
export async function view(
  canvas: HTMLCanvasElement,
  world: () => World,
  select: (p: number) => void,
  progress: (text: string) => void,
  browse: () => boolean,
  initialMotion?: unknown,
  inspectActor?: (id:number)=>void,
) {
  let engine: Engine | WebGPUEngine | undefined;
  if (!location.search.includes("gl2") && (await WebGPUEngine.IsSupportedAsync))
    try {
      const gpu = new WebGPUEngine(canvas);
      await gpu.initAsync();
      engine = gpu;
    } catch (e) {
      console.warn("WebGPU", e);
    }
  const cacheRequested =
    !engine &&
    !location.search.includes("fullrender") &&
    (location.search.includes("scenery") || softwareWebGL());
  engine ??= new Engine(canvas, !cacheRequested, {
    stencil: true,
    preserveDrawingBuffer: true,
  });
  progress("準備林地與水面");
  const scene = new Scene(engine);
  // The offline valley probe supplies indirect light to all glTF PBR
  // skins. Direct lights remain usable even if the .env file is missing.
  const probe = new CubeTexture(
    "./valley.env",
    scene,
    null,
    false,
    null,
    () => {
      scene.environmentTexture = probe;
      water.reflectionTexture = probe;
    },
    (message) => console.warn("環境光載入失敗，保留直接光", message),
    undefined,
    true,
  );
  scene.environmentIntensity = 0.44;
  const gl = cacheRequested ? canvas.getContext("webgl2") : null;
  const cache = gl ? staticScenery(scene, gl) : null;
  if (cache) scene.setRenderingAutoClearDepthStencil(1, false);
  scene.clearColor = new Color4(0.78, 0.86, 0.84, 1);
  scene.fogMode = Scene.FOGMODE_EXP2;
  scene.fogDensity = 0.012;
  scene.fogColor = new C(0.78, 0.86, 0.84);
  const cam = new ArcRotateCamera(
    "field",
    -1.35,
    0.67,
    46,
    new V(0, 0, -3),
    scene,
  );
  const lens = portraitLens(cam);
  const lightRig = animalLight();
  cam.attachControl(canvas, true);
  cam.lowerRadiusLimit = 2;
  cam.upperRadiusLimit = 76;
  cam.lowerBetaLimit = 0.08;
  cam.upperBetaLimit = 1.49;
  cam.minZ = 0.06;
  cam.wheelDeltaPercentage = 0.006;
  cam.pinchDeltaPercentage = 0.006;
  cam.panningSensibility = 85;
  const keys = new Set<string>();
  window.addEventListener("focusin", () => keys.clear());
  window.addEventListener("keydown", (e) => {
    if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey ||
        (e.target instanceof HTMLElement && (e.target.isContentEditable || e.target.closest("input,select,textarea")))) return;
    keys.add(e.code);
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  window.addEventListener("blur", () => keys.clear());
  function pan() {
    if (follow || scope) return;
    const speed = Math.min(100, engine!.getDeltaTime()) * cam.radius * 0.0007;
    const right = Number(keys.has("KeyD")) - Number(keys.has("KeyA"));
    const forward = Number(keys.has("KeyW")) - Number(keys.has("KeyS"));
    cam.target.x +=
      (-Math.sin(cam.alpha) * right - Math.cos(cam.alpha) * forward) * speed;
    cam.target.z +=
      (Math.cos(cam.alpha) * right - Math.sin(cam.alpha) * forward) * speed;
  }
  const paintSky = valley(scene);
  const sun = new DirectionalLight("sun", new V(0.53, -1, 0.44), scene);
  sun.position = new V(-23, 45, -20);
  sun.diffuse = new C(1, 0.88, 0.68);
  sun.intensity = 1.44;
  const sky = new HemisphericLight("sky", V.Up(), scene);
  sky.intensity = 0.74;
  sky.groundColor = new C(0.44, 0.39, 0.33);
  const shadow = new ShadowGenerator(1024, sun);
  shadow.usePoissonSampling = true;
  shadow.setDarkness(0.32);
  sun.autoCalcShadowZBounds = true;
  shadow.bias = 0.00045;
  shadow.normalBias = 0.025;
  const mats = new Map<string, StandardMaterial>();
  function mat(color: string) {
    if (!mats.has(color)) {
      const m = new StandardMaterial(color, scene);
      m.diffuseColor = C.FromHexString("#" + color);
      m.specularColor = new C(0.045, 0.045, 0.045);
      mats.set(color, m);
    }
    return mats.get(color)!;
  }
  const sign = finishes(scene, mat);
  const lookout = lookouts(scene, mat);
  // Retain separate meshes for picking, fading and hiding individual sites.
  // Uniform wood grain and specular response let tints live in vertex colors.
  const cedar = new StandardMaterial("cedar joinery", scene);
  cedar.diffuseTexture = mat("694630").diffuseTexture;
  cedar.specularColor = mat("694630").specularColor;
  const paint = new StandardMaterial("painted joinery", scene);
  paint.specularColor = cedar.specularColor;
  const finishesByCode = new Map<StandardMaterial, StandardMaterial>();
  for (const tint of ["694630", "875b3d", "966944", "68482d"])
    finishesByCode.set(mat(tint), cedar);
  for (const tint of [
    "75513a",
    "d9ad61",
    "366252",
    "a25434",
    "314e47",
    "b6ad8a",
    "a48762",
  ])
    finishesByCode.set(mat(tint), paint);
  // StandardMaterial clamps lighting before vertex tint. Normalize each
  // channel to the palette peak to keep sunlit cedar and brass readable.
  for (const finish of [cedar, paint]) {
    const peak = (finish.diffuseColor = C.Black());
    for (const [original, batch] of finishesByCode)
      if (batch === finish) {
        const tint = original.diffuseColor;
        peak.r = Math.max(peak.r, tint.r);
        peak.g = Math.max(peak.g, tint.g);
        peak.b = Math.max(peak.b, tint.b);
      }
  }
  const groundShade = understory(scene);
  const turf = mat("a8bb77");
  const pack = new Snowpack(turf);
  const setGroundDetail = groundCover(scene, turf, mat("857463"));
  const water = mat("276c68");
  water.specularColor = new C(0.23, 0.27, 0.29);
  // The existing prefiltered valley probe costs no second scene pass.
  const waterGlint = new FresnelParameters({
    leftColor: new C(0.21, 0.26, 0.3),
    rightColor: new C(0.012, 0.019, 0.022),
    power: 0.55,
  });
  water.reflectionFresnelParameters = waterGlint;
  water.specularPower = 115;
  const normalMap = wind(scene);
  water.bumpTexture = normalMap;
  water.emissiveFresnelParameters = new FresnelParameters({
    leftColor: new C(0.07, 0.11, 0.12),
    rightColor: new C(0.009, 0.026, 0.028),
    power: 2.4,
  });
  const reeds = mat("fffef8");
  reeds.diffuseTexture = mineralGrain(scene);
  mat("594330").diffuseTexture = reeds.diffuseTexture;
  reeds.twoSidedLighting = true;
  reeds.backFaceCulling = false;
  reeds.specularColor = C.Black();
  water.alpha = 0.65;
  water.backFaceCulling = false;
  const bed = mat("507c79");
  bed.diffuseTexture = gravel(scene);
  const bedTone=bed.diffuseColor.clone();
  const clearBed=C.FromInts(...schoolBed);
  let tintBank: ((on:boolean)=>void)|undefined;
  const soil = mat("e9d5b5");
  soil.diffuseTexture = bed.diffuseTexture;
  soil.specularColor = C.Black();
  const shale = mat("ada7a1");
  shale.diffuseTexture = bed.diffuseTexture;
  shale.specularColor = C.Black();
  let seed = 974;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;

  const sheets = new Map<number, ReturnType<typeof waterSheet>>();
  const waterMargins = new Map<number, ReturnType<typeof inlet>>();
  const portions = new Map<number, ReturnType<typeof mixedProvisions>>();
  const mixed = new Set<number>();
  const nextFeeds = new Map<number, Feed>();
  const dryFeed = mat("fffcf8");
  dryFeed.backFaceCulling = false;
  dryFeed.twoSidedLighting = true;
  const rationMaterial = dryFeed.clone("silver bait");
  const baitMap = new DynamicTexture(
    "bait flank",
    { width: 512, height: 256 },
    scene,
    true,
  );
  baitSkin(baitMap.getContext() as CanvasRenderingContext2D);
  baitMap.wrapU = baitMap.wrapV = Texture.CLAMP_ADDRESSMODE;
  baitMap.update();
  rationMaterial.diffuseTexture = baitMap;
  rationMaterial.specularColor = new C(0.17, 0.19, 0.2);
  rationMaterial.specularPower = 40;
  rationMaterial.backFaceCulling = false;
  rationMaterial.twoSidedLighting = true;
  function piece(
    root: TransformNode,
    c: string,
    pos: number[],
    size: number[],
    kind = "box",
  ) {
    const m =
      kind === "box"
        ? M.CreateBox("part", {}, scene)
        : kind === "round"
          ? M.CreateSphere("round", { segments: 3 }, scene)
          : M.CreateCylinder(
              "pole",
              {
                diameterTop: 0.74,
                diameterBottom: 1,
                height: 1,
                tessellation: 9,
              },
              scene,
            );
    m.parent = root;
    m.position.set(pos[0], pos[1], pos[2]);
    m.scaling.set(size[0], size[1], size[2]);
    m.material = mat(c);
    m.isPickable = false;
    m.receiveShadows = true;
    return m;
  }
  function surface(name: string, size: number) {
    const t = new DynamicTexture(name, size, scene, true);
    const ctx = t.getContext() as CanvasRenderingContext2D;
    return { t, ctx };
  }
  const { t: leaves, ctx } = surface("branch", 512);
  function branch(
    px: number,
    py: number,
    angle: number,
    length: number,
    n: number,
  ) {
    const ex = px + Math.cos(angle) * length,
      ey = py + Math.sin(angle) * length;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(ex, ey);
    ctx.lineWidth = Math.max(0.65, n * 0.9);
    ctx.strokeStyle = "#493822";
    ctx.stroke();
    if (n > 0) {
      for (let i = -1; i <= 1; i++)
        branch(
          ex,
          ey,
          angle + i * (0.54 + rand() * 0.38),
          length * (0.57 + 0.21 * rand()),
          n - 1,
        );
    } else
      for (let i = 0; i < 18; i++) {
        // Opposite leaf pairs attached to the last twig. Six draws per
        // leaf preserve downstream tree placement and the saved habitat.
        const along = (Math.floor(i / 2) + rand()) / 9;
        const a =
          angle + (i % 2 ? 1 : -1) * (0.53 + rand() * 0.87) + 0.32 * along;
        const l = 14 + 13 * rand(),
          width = 3.8 + rand() * 4.7;
        const x = ex - Math.cos(angle) * length * along;
        const y = ey - Math.sin(angle) * length * along;
        const dx = Math.cos(a),
          dy = Math.sin(a);
        const bend = 0.5 + rand() * 0.6;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(
          x + dx * l * 0.42 - dy * width * bend,
          y + dy * l * 0.42 + dx * width * bend,
          x + dx * l,
          y + dy * l,
        );
        ctx.quadraticCurveTo(
          x + dx * l * 0.59 + dy * width,
          y + dy * l * 0.59 - dx * width,
          x,
          y,
        );
        ctx.fillStyle = ["#384a22", "#6f8638", "#95a953", "#455d26", "#b4bd64"][
          Math.floor(rand() * 5)
        ];
        ctx.fill();
      }
  }
  branch(256, 510, -Math.PI / 2, 136, 5);
  leaves.hasAlpha = true;
  leaves.update();
  const foliage = mat("a0ae84");
  const oakSnow = new Snowpack(foliage, true);
  foliage.diffuseTexture = leaves;
  foliage.backFaceCulling = false;
  foliage.twoSidedLighting = true;
  foliage.emissiveColor = new C(0.055, 0.069, 0.017);
  const { t: ripple, ctx: pond } = surface("pond", 512);
  pond.fillStyle = "#266966";
  pond.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 14000; i++) {
    const px = rand() * 512,
      py = rand() * 512;
    pond.fillStyle = rand() > 0.5 ? "#d0ffea26" : "#0e304934";
    pond.beginPath();
    pond.ellipse(px, py, rand() * 14, rand() * 1.7, rand() * 0.27, 0, 6.29);
    pond.fill();
  }
  ripple.wrapU = ripple.wrapV = Texture.WRAP_ADDRESSMODE;
  ripple.update();
  ripple.uScale = ripple.vScale = 4;
  water.diffuseTexture = ripple;
  water.diffuseColor = new C(0.63, 0.68, 0.67);
  const cards: Card[] = [];
  function tree(root: TransformNode, distant = false) {
    const wood = "594330";
    const pole = (pos: number[], size: number[]) => {
      const m = M.CreateCylinder(
        "bough",
        {
          diameterTop: 0.31,
          diameterBottom: 1,
          height: 1,
          tessellation: distant ? 3 : 7,
          cap: Mesh.NO_CAP,
        },
        scene,
      );
      m.parent = root;
      m.position.copyFromFloats(pos[0], pos[1], pos[2]);
      m.scaling.copyFromFloats(size[0], size[1], size[2]);
      m.material = mat(wood);
      return m;
    };
    const trunk = new Mesh("root flare", scene);
    const shape = bole(distant),
      normals: number[] = [];
    VertexData.ComputeNormals(shape.positions, shape.indices, normals);
    Object.assign(new VertexData(), shape, { normals }).applyToMesh(trunk);
    trunk.parent = root;
    trunk.material = mat(wood);
    for (let j = 0; j < 9; j++) {
      const f = fork(j, 1.4 + rand());
      const limb = pole(
        [f.x * 0.38, f.y + f.rise * 0.38, f.z * 0.38],
        [0.19, f.length * 0.76, 0.19],
      );
      limb.rotation.set(0, f.yaw, f.roll);
      for (let k = 0; k < 2; k++) {
        const tilt = 0.22 + rand() * 0.32;
        // Upper forks carry inward-facing leaves across the crown even
        // in the reduced mesh. Keep the seed consumption identical.
        const crown = j >= 6 && k === 0;
        if (distant && j % 3 !== 0 && k !== (j >= 6 ? 0 : j % 2)) continue;
        const width = 3.78 + 0.64 * Math.cos(2.9 * j + k),
          height = 3.36 + 0.54 * Math.sin(4 * j + 2 * k + tilt);
        const m = M.CreatePlane("branch", { width, height }, scene);
        m.material = foliage;
        m.parent = root;
        // Attach the painted branch base to the limb, even after tilt.
        m.rotation.set(
          crown ? -1.02 - tilt * 0.3 : k ? tilt : -tilt,
          f.yaw + Math.PI / 2,
          (crown ? 0.08 : k ? 0.35 : -0.3) + 0.18 * Math.sin(j * 3.6 + k),
        );
        const matrix = Matrix.RotationYawPitchRoll(
          m.rotation.y,
          m.rotation.x,
          m.rotation.z,
        );
        const offset = V.TransformNormal(
          new V(0, height * (510 / 512 - 0.5), 0),
          matrix,
        );
        m.position
          .set(f.x * 0.74, f.y + f.rise * 0.74, f.z * 0.74)
          .addInPlace(offset);
        if (!distant) {
          const corner = (x: number, y: number) =>
            V.TransformNormal(
              new V(x * width, y * height, 0),
              matrix,
            ).addInPlace(m.position);
          cards.push([corner(-0.5, 0.5), corner(0.5, 0.5), corner(-0.5, -0.5)]);
        }
      }
    }
  }
  function batch(root: TransformNode) {
    const byMaterial = new Map<unknown, Mesh[]>();
    for (const m of root.getChildMeshes() as Mesh[]) {
      if (!byMaterial.has(m.material)) byMaterial.set(m.material, []);
      byMaterial.get(m.material)!.push(m);
    }
    const m = Mesh.MergeMeshes(
      [...byMaterial.values()].map((ms) => Mesh.MergeMeshes(ms, true, true)!),
      true,
      true,
      undefined,
      false,
      true,
    )!;
    m.isPickable = false;
    m.receiveShadows = true;
    shadow.addShadowCaster(m);
    return m;
  }
  const { t: needles, ctx: needleCanvas } = surface("conifer spray", 512);
  spray(needleCanvas);
  needles.wrapU = needles.wrapV = Texture.CLAMP_ADDRESSMODE;
  needles.hasAlpha = true;
  needles.update();
  mat("503c2d").diffuseTexture = reeds.diffuseTexture;
  const evergreen = mat("abc4ab");
  const firSnow = new Snowpack(evergreen, true);
  evergreen.diffuseTexture = needles;
  evergreen.backFaceCulling = false;
  evergreen.twoSidedLighting = true;
  evergreen.emissiveColor = new C(0.035, 0.067, 0.054);
  function conifer(far: boolean) {
    const root = new TransformNode("conifer", scene);
    const trunk = bole(far);
    for (let i = 1; i < trunk.positions.length; i += 3)
      trunk.positions[i] *= 1.64;
    for (const [shape, material] of [
      [trunk, mat("503c2d")],
      [whorls(far), evergreen],
    ] as const) {
      const m = new Mesh("evergreen", scene);
      const normals: number[] = [];
      VertexData.ComputeNormals(shape.positions, shape.indices, normals);
      Object.assign(new VertexData(), shape, { normals }).applyToMesh(m);
      m.material = material;
      m.parent = root;
    }
    const merged = batch(root);
    root.dispose();
    return merged;
  }
  const forest = new TransformNode("forest", scene);
  const treeSeed = seed;
  tree(forest);
  const oak = batch(forest);
  // Replay the same branch layout without perturbing the forest seed.
  seed = treeSeed;
  const outer = new TransformNode("outer tree", scene);
  tree(outer, true);
  oak.addLODLevel(22, batch(outer));
  oak.position.set(24, 0, 0);
  const fir = conifer(false);
  fir.addLODLevel(22, conifer(true));
  fir.name = "tree";
  let planted = false;
  function perimeter(a: number, r: number, lower: boolean) {
    const x = r * Math.cos(a),
      z = r * Math.sin(a);
    const needle = stand(x, z, lower);
    const tree = needle
      ? planted
        ? fir.createInstance("tree")
        : fir
      : oak.createInstance("tree");
    planted ||= needle;
    tree.position.set(x, 0, z);
    tree.rotation.y = a + Math.sin(z * 11.3 + x * 4.7) * 2;
    return { tree, needle };
  }
  for (let i = 0; i < 58; i++) {
    const a = rand() * 6.28,
      r =
        (24 + rand() * 17) /
        Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
    const { tree: t, needle } = perimeter(a, r, false);
    t.scaling.setAll(0.82 + rand() * 0.75);
    if (needle) t.scaling.y *= 1.21;
  }
  // A second growth layer inside the treeline, below the main canopy.
  for (let i = 0; i < 42; i++) {
    const a = i * 2.39996,
      r =
        (26 + rand() * 10) /
        Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
    const { tree: t } = perimeter(a, r, true);
    t.scaling.set(
      0.98 + rand() * 0.5,
      0.46 + rand() * 0.34,
      0.92 + rand() * 0.35,
    );
  }
  // Snapshot before habitat trees are instanced. Trees beyond the editable
  // grid can still stand between a close orbit and a perimeter facility.
  const fringe = [oak, ...oak.instances, fir, ...fir.instances];
  for (const t of fringe)
    t.position.y = forestHeight(t.position.x, t.position.z) - 0.05;
  let clippingFringe = false;
  const field = new Mesh("forest floor", scene);
  const floor = forestFloor();
  Object.assign(new VertexData(), floor, {
    uvs2: floor.uvs.map((v) => 2 * v - 0.5),
  }).applyToMesh(field);
  // Draw the nearby opaque land before the overlapping distant layers.
  const order = new Map([
    ["forest floor", 1],
    ["mist ridges", 2],
    ["valley sky", 3],
  ]);
  scene.setRenderingOrder(
    0,
    (a, b) =>
      (order.get(a.getMesh().name) ?? 0) - (order.get(b.getMesh().name) ?? 0),
  );
  const earth = mat("819052");
  const forestPack = new Snowpack(earth);
  const floorTexture = new Texture("./grass.jpg", scene);
  floorTexture.uScale = floorTexture.vScale = 12;
  earth.diffuseTexture = floorTexture;
  earth.ambientTexture = forestShade(scene, fringe);
  earth.diffuseColor = new C(0.323, 0.406, 0.309);
  field.material = earth;
  field.isPickable = false;
  const bladeMaterial = mat("738641");
  bladeMaterial.backFaceCulling = false;
  bladeMaterial.twoSidedLighting = false;
  bladeMaterial.emissiveColor = new C(0.019, 0.028, 0.008);
  // Static clumps share a vertex buffer. A tapered tip keeps close-ups free
  // of billboard-shaped ends while retaining every seeded blade.
  let cutShore: ReturnType<typeof blocks> | undefined;
  let cutRush: ReturnType<typeof blocks> | undefined;
  function makeGrass(matrices: number[]) {
    if (!matrices.length) return;
    const count = matrices.length / 16;
    const positions = new Float32Array(count * 9);
    const normals = new Float32Array(count * 9);
    const colors = new Float32Array(count * 12);
    const indices: number[] = [];
    for (let i = 0; i < count; i++) {
      const m = i * 16;
      const length = Math.hypot(
        matrices[m + 4],
        matrices[m + 5],
        matrices[m + 6],
      );
      for (let j = 0; j < 3; j++) {
        const tip = j === 2;
        const width = tip ? 0.062 : j === 0 ? -0.023 : 0.023;
        const height = tip ? 0.208 : -0.22;
        for (let k = 0; k < 3; k++) {
          positions[i * 9 + j * 3 + k] =
            matrices[m + 12 + k] +
            width * matrices[m + k] +
            height * matrices[m + 4 + k];
          // A leaning blade must still start below the ground plane.
          if (k === 1 && !tip)
            positions[i * 9 + j * 3 + k] = matrices[m + 13] - 0.22 * length;
          normals[i * 9 + j * 3 + k] = matrices[m + 4 + k] / length;
        }
        colors.set(
          tip ? [1, 0.96, 0.69, 1] : [0.26, 0.35, 0.19, 1],
          i * 12 + j * 4,
        );
      }
      indices.push(3 * i, 3 * i + 1, 3 * i + 2);
    }
    const data = new VertexData();
    Object.assign(data, { positions, normals, colors, indices });
    const grass = new Mesh("rush", scene);
    data.applyToMesh(grass);
    // Each rock contributes nine contiguous shoreline rush blades.
    cutRush = blocks(
      grass,
      Array.from({ length: count / 9 }, (_, i) => (i + 1) * 27),
    );
    grass.parent = details;
    grass.material = bladeMaterial;
    grass.isPickable = false;
  }
  const details = new TransformNode("buildings", scene);
  const leavesLow = mat("fffef9");
  leavesLow.backFaceCulling = false;
  leavesLow.specularColor = C.Black();
  leavesLow.ambientTexture = groundShade.texture;
  let grassMotion: ReturnType<typeof tread> | undefined;
  let flushGrass: ((now: number) => void) | undefined;
  let cutMeadow: ReturnType<typeof blocks> | undefined;
  let cutReeds: ReturnType<typeof blocks> | undefined;
  const cull = visibility(scene, cam);
  const position = (p: number) => at(p, world().land[p].h * step);
  // Keep roofs at the end of each existing material batch. During a
  // facility inspection draw only its lower prefix, without a second mesh.
  const interiors = new Map<Mesh, number>();
  let inspected: number | undefined;
  let amenityTarget: number | undefined;
  // Preserve separate bounds before merging only during clearance diagnostics.
  const structures = new URLSearchParams(location.search).has("fit")
    ? new Map<number, number[][]>() : undefined;
  const facilities = new Map<number, Mesh[]>();
  const visitor = visitors(scene, !!cache);
  const bins = new Map<number,ReturnType<typeof wasteView>>();
  const tills = new Map<number, ReturnType<typeof giftDisplay>>();
  let updateSluice:ReturnType<typeof sluiceDisplay>|undefined;
  const doors = new Map<number, TransformNode>();
  const localTrees = new Map<number, ReturnType<typeof oak.createInstance>>();
  const autumn = autumnLeaves(scene, !!cache, localTrees);
  let school: number[] = [];
  let inspectingPond = false;
  let highlightFish=true, highlightFlight=false;
  const rimColor=new C(1,.91,.61);
  let raining = false,
    dusk = false;
  const projectSun = sunprint(
    ctx.canvas,
    cards,
    groundShade.texture.getSize().width,
  );
  let refreshShade: () => void;
  // Rails and their shadows are baked into static batches. Rebuild only on
  // opening or sealing a breach, never for individual rescue steps.
  let gap: number | undefined;
  const border=fringe.map(t=>t.position.clone());
  let close = false, underside=false;
  function rebuild() {
    const factor=sideOf(world())/15,delta=(factor-1)*22.5;
    const ridges=scene.getMeshByName("mist ridges")!, dome=scene.getMeshByName("valley sky")!;
    ridges.unfreezeWorldMatrix();
    ridges.scaling.set(factor,Math.sqrt(factor),factor);ridges.position.set(delta,0,delta);ridges.freezeWorldMatrix();
    dome.scaling.setAll(factor===1?1:factor*1.5);dome.position.set(delta,0,delta);
    floorTexture.uScale=floorTexture.vScale=12*factor;
    field.scaling.set(factor,1,factor);field.position.set(delta,0,delta);
    fringe.forEach((t,i)=>{t.position.x=border[i].x*factor+delta;t.position.z=border[i].z*factor+delta});
    if(!close)cam.upperRadiusLimit=factor>1?560:76;
    gap = openBreach(world());
    if (school.length) focus(follow);
    tintBank=undefined;
    doors.clear();
    autumn.reset();
    localTrees.clear();
    facilities.clear();
    structures?.clear();
    bins.clear();
    tills.clear();
    interiors.clear();
    inspected = undefined;
    cache?.invalidate();
    seed = 321;
    for (const child of details.getChildren()) child.dispose();

    portions.clear();
    cutReeds = undefined;
    cutMeadow = undefined;
    grassMotion = undefined;
    flushGrass = undefined;
    cutRush = undefined;
    cutShore = undefined;
    waterMargins.clear();
    sheets.clear();
    updateSluice=undefined;
    const sluice=world().watch?.sluice;
    // Draw water under the mechanical screen without changing routing.
    const baseTiles=underDeck(world().land);
    const groundTiles=sluice ? baseTiles.map((c,p)=>p===sluice.door?{...c,type:"池塘" as const}:c) : baseTiles;
    const shapeCoast = coast(groundTiles);
    const zones = habitats(world());
    let ordinal = 0;
    const blades: number[] = [];
    const waterTiles: Mesh[] = [];
    const shores: Mesh[] = [];
    const beams: BeamPrint[] = [];
    mixed.clear();
    const menus=trayMenus(world());
    world().land.forEach(({ type, h, stock }, p) => {
      // Tile-local seed prevents rebuilding a pond from moving distant trees.
      seed = (Math.imul(7919, p) + 321) >>> 0;
      const base = position(p);
      const part = new TransformNode("unit", scene);
      part.parent = details;
      part.position = base;
      const box = (
        c: string,
        a: number,
        b: number,
        d: number,
        u: number,
        v: number,
        w: number,
      ) => {
        if (
          b > 0.12 &&
          Math.max(u, v, w) >= 0.6 &&
          ["禮品店", "茶屋", "入口", "觀景臺", "圍欄", "工作門"].includes(type)
        )
          beams.push([base.x + a, b, base.z + d, u, v, w]);
        return piece(part, c, [a, b, d], [u, v, w]);
      };
      const lot=world().land[p];
      if(lot.front!==undefined&&!lot.house)part.rotation.y=Math.atan2(x(p)-x(lot.front),z(p)-z(lot.front));
      if(lot.wingOf!==undefined){
        const q=lot.wingOf;
        part.rotation.y=Math.atan2(x(p)-x(q),z(p)-z(q));
        if(world().vet?.clinic?.pharmacy?.site===p){
          // Insulated store with a recessed transfer door toward the clinic.
          box("968976",0,.075,0,2.95,.15,2.95);
          box("e0d6b8",0,1.05,.08,2.57,1.8,2.48);
          box("294e49",0,1,-1.18,1.23,1.72,.1);
          for(const i of [-1,1]){
            box("77b0a8",i*.29,1.38,-1.24,.48,.58,.04);
            box("dab57a",i*.1,.84,-1.26,.045,.21,.06);
            box("326758",i*1.3,1.37,0,.05,.7,1.75);
            for(let j=-3;j<=3;j++)box("cfb38b",i*1.35,1.38,j*.25,.075,.77,.05);
            box("35514b",0,1.04,i*1.32,2.67,.12,.07);
          }
          box("4e8379",0,2,0,2.98,.17,2.98);
          for(let j=-4;j<=4;j++)box("345f55",j*.324,2.1,0,.035,.048,2.93);
          for(const [a,b] of [[1.1,.34],[.34,1.1]])box("fbf6d6",0,2.14,0,a,.04,b);
          return;
        }
        if(world().shelters?.sites[q]?.lot===p){
          facilities.set(p,[]);part.metadata=p;
          box("8a8068",0,.024,0,2.9,.048,2.99);
          for(let j=-5;j<=5;j++)box(j%2?"ad946f":"c1a87c",0,.06,j*.264,2.85,.04,.249);
          box("ffd679",0,.09,-1.22,2.3,.015,.12);
          sign(part,"避難處");
          tills.set(p,shelterDisplay(q,box,!!cache));
          beams.push([base.x,3.12,base.z,2.95,.22,2.95]);
          return;
        }
        if(world().boat?.line?.pavilion===p){
          // Open gangway facing the road, two rows under a slatted sail roof.
          box("6b5848",0,.025,0,2.96,.05,2.98);
          for(let j=-6;j<=6;j++)box(j%2?"ad855b":"bf9869",0,.063,j*.225,2.9,.07,.212);
          for(const i of [-1,1]){
            for(const j of [-1,1]){
              box("4c4030",1.38*i,1.24,1.3*j,.105,2.48,.105);
              box("d3ac6b",1.38*i,2.15,1.3*j,.15,.16,.15);
            }
            box("315558",1.38*i,.89,0,.095,.1,2.65);
            box("315558",0,2.37,1.3*i,2.94,.12,.12);
          }
          for(let j=-5;j<=5;j++)box(j%2?"ede1bb":"368989",j*.265,2.47+.009*j*j,0,.274,.075,2.91).rotation.z=j*.068;
          box("315558",0,.92,1.31,2.8,.12,.11);
          for(const j of [-1,1])box("f0c360",0,.106,.44*j-.35,2.45,.016,.049);
          return;
        }
        if(world().land[q].type==="步道"){
          box("847663",0,.025,0,2.95,.05,2.96);
          for(let i=-5;i<=5;i++)box(i%2?"bba47c":"c5b189",0,.065,i*.26,2.86,.04,.245);
          box("eac363",0,.09,-1.18,2.68,.018,.095);
          for(const i of [-1,1]){
            for(const j of [-1,1])box("254944",i*1.32,1.22,j*1.12,.105,2.37,.105);
            box("174b45",i*.73,2.5,0,1.55,.13,2.98).rotation.z=-i*.21;
            box("e2a650",i*1.47,2.33,0,.055,.095,2.96);
            for(let k=0;k<3;k++)box("96653e",i*1.32,.48+k*.25,0,.08,.09,2.2);
            box("364944",i*.91,.29,.88,.1,.48,.44);
          }
          for(let j=0;j<4;j++)box("b57847",0,.55,.68+j*.13,2.34,.08,.118);
          for(let j=0;j<3;j++)box("96653e",0,.78+j*.16,1.12,2.34,.13,.08);
          box("34564c",0,2.68,0,.15,.11,2.98);
          return;
        }
        box("746656",0,.08,0,2.86,.16,2.94);
        for(let k=-5;k<=5;k++)box(k%2?"a88156":"ba956c",0,.18,k*.25,2.7,.06,.235);
        for(const i of [-1,1])for(const j of [-1,1])box("594633",i*1.2,1.22,j*1.15,.13,2.36,.13);
        const loading=world().land[q].type!=="觀景臺";
        for(let k=-5;k<=5;k++)if(!loading||Math.abs(k)>2)box("806949",k*.23,1.16,1.18,.18,1.96,.09);
        if(loading){
          box("283d38",0,1.17,1.14,1.24,1.96,.11);
          for(const side of [-1,1]){
            box("497367",side*.29,1.13,1.21,.55,1.82,.07);
            box("243f42",side*.29,1.65,1.26,.4,.42,.04);
            box("edc47b",side*.09,1.06,1.28,.04,.34,.07);
            box("efd295",side*.79,1.72,1.28,.14,.26,.16);
          }
          box("34554c",0,2.16,1.28,1.94,.09,.44).rotation.x=.16;
          box("f5bd63",0,.22,1.39,1.34,.02,.08);
        }
        for(const i of [-1,1]){
          box("4a675f",.71*i,2.51,0,1.55,.17,2.96).rotation.z=-i*.29;
          for(let j=0;j<3;j++)box("a47c51",i*1.2,.48+j*.25,0,.1,.11,2.3);
        }
        box("334c45",0,2.78,0,.19,.16,3);
        return;
      }
      if (type === "員工道") staffMark(world(),p,box);
      if(world().shelters?.sites[p]&&world().shelters!.sites[p].lot===undefined){
        facilities.set(p,[]);part.metadata=p;
        sign(part,"避難處");
        tills.set(p,shelterDisplay(p,box,!!cache));
        beams.push([base.x,3.12,base.z,2.95,.22,2.95]);
      }
      if(world().vet?.clinic?.site===p){
        facilities.set(p,[]);part.metadata=p;
        sign(part,"診療站");
        tills.set(p,clinicDisplay(p,box,!!cache,!!world().vet?.clinic?.bench,!!world().vet?.clinic?.hatch));
        beams.push([base.x,3.16,base.z,2.97,.22,2.97]);
        return;
      }
      const amenity=world().amenities?.sites[p];
      if(amenity){
        facilities.set(p,[]);part.metadata=p;
        sign(part,amenity.kind);
        bins.set(p,wasteView(part,p,piece,!!cache));
        tills.set(p,amenityDisplay(amenity.kind,p,box,!!cache,
          (color,pos,size)=>piece(part,color,pos,size,"round")));
        beams.push([base.x,2.96,base.z,2.97,.22,2.97]);
        return;
      }
      if (type === "驛站" && world().inns?.sites[p]) {
        facilities.set(p, []);
        part.metadata = p;
        tills.set(p, innDisplay(part,p,box,visitor));
        beams.push([base.x,4.96,base.z,2.9,.22,2.9]);
        return;
      }
      if (type === "驛站" && !world().land[p].house) lodge(box);
      if (type === "棧橋") timberSpan(world(),p,box);
      if (groundTiles[p].type === "池塘") {
        const dist = inlet(groundTiles, p);
        waterMargins.set(p, dist);
        const pool = M.CreateGround(
          "inlet",
          { width: 3, height: 3, subdivisions: 12 },
          scene,
        );
        pool.position = base.clone();
        const verts = pool.getVerticesData("position")!,
          coords = pool.getVerticesData("uv")!;
        const shades: number[] = [];
        for (let i = 0; i < verts.length; i += 3) {
          const u = verts[i],
            v = verts[i + 2],
            fx = u + base.x,
            fz = v + base.z;
          const [wx, wz] = shapeCoast.shift(fx, fz);
          verts[i] = wx - base.x;
          verts[i + 2] = wz - base.z;
          const { d, margin, water: surfaceY, rim, toe } = dist(u, v);
          verts[i + 1] = surfaceY;
          coords[(i / 3) * 2] = wx / 22;
          coords[(i / 3) * 2 + 1] = wz / 22;
          const bank = Math.max(0, 1 - margin);
          shades.push(
            0.75 + bank * 0.85,
            0.92 + bank * 0.3,
            1 - bank * 0.19,
            1,
          );
          if (
            (d === 0.25 || (d === 0.5 && toe > 0)) &&
            rand() < 0.17 &&
            rim === 0 &&
            Math.min(Math.abs(u), Math.abs(v)) > (d === 0.5 ? 0.75 : 0.5) &&
            !near(p, world()).some(
              (i) =>
                world().land[i].type === "食臺" &&
                Math.hypot(fx - axis(x(i)), fz - axis(z(i))) < 2.05,
            )
          ) {
            const stone = piece(
              part,
              "ada7a1",
              [verts[i], 0.073, verts[i + 2]],
              [
                0.16 + rand() * 0.47,
                0.09 + rand() * 0.17,
                0.11 + rand() * 0.23,
              ],
              "round",
            );
            stone.rotation.y = rand() * 6;
            const shape = stone.getVerticesData("position")!;
            const tint = [];
            for (let k = 0; k < shape.length; k += 3) {
              const seed = fx * 7 + fz * 11;
              const cut =
                Math.sin(seed + shape[k] * 5 + shape[k + 2] * 3) * 0.12;
              shape[k] += 0.16 * shape[k + 1];
              shape[k + 1] = Math.max(
                -0.4,
                Math.min(0.36 + cut, shape[k + 1] + cut * 0.6),
              );
              shape[k + 2] *= 1 + cut;
              const l = 0.85 + shape[k + 1] * 0.5 + 0.22 * Math.sin(seed);
              tint.push(l, l * 1.04, l * 1.15, 1);
            }
            const normals: number[] = [];
            VertexData.ComputeNormals(shape, stone.getIndices()!, normals);
            stone.setVerticesData("position", shape);
            stone.setVerticesData("normal", normals);
            stone.setVerticesData("color", tint);
            const uv = stone.getVerticesData("uv")!;
            for (let j = 0; j < uv.length; j++) uv[j] *= 0.092;
            stone.setVerticesData("uv", uv);
            shores.push(stone);
            for (let q = 0; q < 9; q++) {
              const scale = 0.28 + rand() * 1.2;
              blades.push(
                ...Matrix.Compose(
                  new V(scale, scale, scale),
                  Quaternion.RotationYawPitchRoll(
                    q * 2.4,
                    rand() - 0.5,
                    rand() - 0.5,
                  ),
                  base.add(
                    new V(
                      verts[i] + rand() * 0.2,
                      0.19 * scale,
                      verts[i + 2] + rand() * 0.21,
                    ),
                  ),
                ).asArray(),
              );
            }
          }
        }
        sheets.set(p, waterSheet(verts, pool.getIndices()!, base.y));
        pool.setVerticesData("position", verts);
        pool.setVerticesData("uv", coords);
        pool.setVerticesData("color", shades);
        pool.material = water;
        pool.metadata = p;
        waterTiles.push(pool);
      }
      if (type === "草地") {
        const span=underBridge(world(),p);
        if(span){
          if(moveBy(span.from,0,1)===p){
            facilities.set(p,[]);part.metadata=p;
            tills.set(p,treetopDisplay(span,(c,a,b,d,u,v,w,round)=>{
              const mesh=piece(part,c,[a,b,d],[u,v,w],round?"pole":"box");
              mesh.name="part";return mesh;
            },!!cache));
          }
          beams.push([base.x+deckX,2.29,base.z,.69,.11,3]);
          return;
        }
        if(world().canopy?.sites[p]){
          facilities.set(p,[]);part.metadata=p;
          tills.set(p,canopyDisplay(p,(c,a,b,d,u,v,w,round)=>{
            const mesh=piece(part,c,[a,b,d],[u,v,w],round?"pole":"box");
            mesh.name="part";return mesh;
          },!!cache,world().treetop?.lines.some(l=>l.from===p)));
          beams.push([base.x,2.35,base.z,2.52,.11,2.51]);
          return;
        }
        const oakSite = naturalTree(world(),p);
        if (oakSite) {
          const t = oak.createInstance("canopy");
          t.parent = part;
          localTrees.set(p, t);
          t.metadata={cell:p,natural:true};
          t.position.setAll(0);
          t.scaling.setAll(oakSite.scale);
          t.rotation.y = oakSite.yaw;
        }
      }
      if (type === "林木") {
        const park=world(), wood=park.land[p].wood;
        const t = (wood==="針葉" ? fir : oak).createInstance("tree");
        t.parent = part;
        localTrees.set(p, t);
        t.position.setAll(0);
        if (wood) {
          t.rotation.y=sampleTree(park.expedition?.seed ?? 497,p,5)*Math.PI*2;
          t.scaling.setAll(.74+.39*sampleTree(park.expedition?.seed ?? 497,p,6));
          if(wood==="針葉") t.scaling.y*=1.12;
          t.position.x=(sampleTree(park.expedition?.seed ?? 497,p,7)-.5)*.68;
          t.position.z=(sampleTree(park.expedition?.seed ?? 497,p,8)-.5)*.68;
          t.position.y=soilHeight(park.land,base.x+t.position.x,base.z+t.position.z)-base.y-.025;
          t.metadata={wood,cell:p};
        }
      }
      if(sluice?.door===p){
        updateSluice=sluiceDisplay(sluice,box,!!cache);
        return;
      }
      if (type === "圍欄" || type === "工作門") {
        const vertical = (i: number) =>
          ["圍欄", "工作門"].includes(world().land[i]?.type);
        const door = type === "工作門";
        const alongX =
          (x(p) > 0 && vertical(moveBy(p,-1,0))) ||
          (x(p) < sideOf(world()) - 1 && vertical(moveBy(p,1,0))) ||
          (!vertical(moveBy(p,0,-1)) && !vertical(moveBy(p,0,1)));
        if (gap === p) {
          // Two snapped rail ends, exposed wood and striped safety posts.
          const horizontal = x(world().watch!.incident!.outside)===x(p);
          for (const side of [-1,1]) {
            const rail = (color:string, offset:number, y:number, length:number, height:number, depth:number) =>
              box(color, horizontal ? side*offset : 0, y, horizontal ? 0 : side*offset,
                horizontal ? length : depth, height, horizontal ? depth : length);
            // Keep the centre 2.5 units clear through the entire rail stack.
            rail("795238",1.4,.69,.14,1.38,.16);
            for(const y of [.98,1.23]) rail("f4af42",1.4,y,.16,.12,.18);
            for (let j=0;j<6;j++) {
              const drop = .12 + ((j*7+side+1)%5)*.06;
              const len = .14 + (j%3)*.025;
              const y = .22+j*.23;
              const angle = side*drop*(horizontal ? 1 : -1);
              const axis = horizontal ? "z" : "x";
              rail("554538",1.5-len/2,y-drop*len*.5,len,.05,.05).rotation[axis]=angle;
              rail("ca9a63",1.5-len,y-drop*len,.08,.048,.046).rotation[axis]=angle;
            }
          }
          return;
        }
        if (door) {
          const frame = new TransformNode("staff passage", scene);
          facilities.set(p, []);
          frame.metadata = p;
          frame.parent = part;
          frame.rotation.y = alongX ? 0 : Math.PI / 2;
          for (const side of [-1, 1]) {
            piece(frame, "75513a", [0.86 * side, 1.13, 0], [0.16, 2.26, 0.18]);
            piece(frame, "d9ad61", [0.86 * side, 1.55, 0], [0.18, 0.16, 0.2]);
          }
          piece(frame, "366252", [0, 2.27, 0], [2.09, 0.19, 0.34]);
          const panel = new TransformNode("sliding gate", scene);
          const movingRails: Mesh[] = [];
          doors.set(p, panel);
          for (let j = 0; j <= 9; j++) {
            const rail = j < 3;
            const mesh = piece(
              panel,
              j === 2 ? "d9ad61" : "366252",
              rail ? [0, 0.16 + j * 0.68, 0] : [(j - 6) * 0.234, 0.84, 0],
              rail ? [1.58, 0.087, 0.062] : [0.047, 1.36, 0.047],
            );
            movingRails.push(mesh);
          }
          const slide = Mesh.MergeMeshes(
            movingRails,
            true,
            true,
            undefined,
            false,
            true,
          )!;
          slide.name = "gate rails";
          panel.parent = frame;
          slide.parent = panel;
          slide.isPickable = false;
          if (cache) slide.renderingGroupId = 1;
          facilities.get(p)!.push(slide);
        }
        for (const [dx, dz] of [
          [0, 1],
          [0, -1],
          [1, 0],
          [-1, 0],
        ]) {
          if (!vertical(moveBy(p,dx,dz)) || x(p) + dx < 0 || x(p) + dx >= sideOf(world()))
            continue;
          const span = door ? 0.66 : 1.56;
          for (let i = 0; i < 6; i++)
            box(
              "554538",
              dx * (door ? 1.17 : 0.75),
              0.22 + i * 0.23,
              dz * (door ? 1.17 : 0.75),
              dx ? span : 0.045,
              0.045,
              dz ? span : 0.045,
            );
        }
        if (!door) box("795238", 0, 0.78, 0, 0.21, 1.56, 0.21);
      }
      if (type === "食臺") {
        // Provide a landing surface beyond the food rim for the raptors'
        // hind claws. Keep the board tops level with the planted pad datum.
        const resident = zones.get(p);
        if (resident && catalog[resident].domain === "飛行") {
          for (const side of [-1, 1]) {
            box("68482d", 0, 0.025, side * 0.68, 1.9, 0.05, 0.43);
            for (let j = 0; j < 3; j++) {
              const z = side * (0.551 + j * 0.155);
              box(j === 1 ? "875b3d" : "966944", 0, 0.074, z, 1.9, 0.048, 0.15);
              for (const end of [-1, 1])
                box("68482d", end * 0.853, 0.098, z, 0.026, 0.003, 0.026);
            }
            box("68482d", side * 0.833, 0.025, 0, 0.22, 0.05, 0.95);
            box("875b3d", side * 0.837, 0.074, 0, 0.22, 0.048, 0.944);
          }
        }
        for (const side of [-1, 1]) {
          box("68482d", side * 0.51, 0.019, 0, 0.13, 0.038, 0.94);
          box("875b3d", 0, 0.085, side * 0.449, 1.44, 0.084, 0.058);
          box("875b3d", side * 0.691, 0.085, 0, 0.058, 0.084, 0.84);
        }
        for (let j = -2; j <= 2; j++)
          box("966944", 0, 0.061, 0.168 * j, 1.34, 0.046, 0.164);
        const menu=menus.get(p) ?? ["魚料"];
        if (menu.length>1) mixed.add(p);
        const serve = menu.length>1
          ? mixedProvisions(scene,part,dryFeed,rationMaterial,!!cache,menu)
          : provisions(scene,part,menu[0]==="魚料"?rationMaterial:dryFeed,menu[0]==="顆粒",!!cache,menu[0]==="植物");
        serve(stock);
        portions.set(p, serve);
      }
      if (type === "禮品店" || type === "茶屋" || type === "入口" || type === "觀景臺" || (type === "驛站" && world().land[p].house)) {
        if(type==="茶屋"||type==="禮品店") bins.set(p,wasteView(part,p,piece,!!cache));
        facilities.set(p, []);
        part.metadata = p;
        const design = world().land[p].house;
        if (design) {
          teaHouse(part, design, piece, sign);
          if (type === "禮品店") tills.set(p, giftVendor(part, p, visitor));
          beams.push([base.x, 2.98, base.z, 2.96, 0.19, 2.96]);
          return;
        }
        pavilion(world(), p, box);
        for (const i of [-1, 1])
          for (const j of [-1, 1])
            box("694630", i * 1.24, 1.46, j * 1.2, 0.16, 2.92, 0.16);
        if (type !== "觀景臺") {
          box("694630", 0, 2.55, -1.25, 2.38, 0.65, 0.14);
          if (type === "禮品店") {
            sign(part, "gift");
            tills.set(p, giftDisplay(part, p, piece, visitor));
            return;
          }
          sign(part, type === "茶屋");
          if (type === "茶屋") {
            box("875b3d", 0, 0.5, 0.77, 2.82, 1, 1.26);
            box("a48762", 0, 1, 0.77, 2.96, 0.12, 1.36);
            for (let j = -8; j <= 8; j++)
              box(
                j % 3 ? "966944" : "875b3d",
                j * 0.163,
                0.5,
                0.12,
                0.155,
                0.86,
                0.06,
              );
            for (const h of [0.1, 0.87, 1.57, 2.03])
              box(
                "694630",
                0,
                h,
                h < 1 ? 0.08 : 1.13,
                2.8,
                0.07,
                h < 1 ? 0.064 : 0.35,
              );
            for (const h of [1.06, 1.61, 2.07])
              for (let j = -3; j <= 3; j++) {
                const cup = h === 1.06;
                if (cup && Math.abs(j) < 2) continue;
                const height = cup ? 0.17 : 0.23 + 0.05 * (j % 2);
                const px = j * (cup ? 0.29 : 0.323),
                  pz = cup ? 0.32 : 1.12;
                const jar = piece(
                  part,
                  j % 2 ? "b6ad8a" : "314e47",
                  [px, h + height / 2, pz],
                  [cup ? 0.124 : 0.165, height, cup ? 0.124 : 0.165],
                  "pole",
                );
                jar.name = "part";
                jar.rotation.x = Math.PI;
                const rim = piece(
                  part,
                  "694630",
                  [px, h + height, pz],
                  [cup ? 0.123 : 0.18, 0.024, cup ? 0.123 : 0.18],
                  "pole",
                );
                rim.name = "part";
              }
          }
        } else {
          box("694630", 0, 3.366, -1.136, 1.52, 0.77, 0.084).rotation.x = 0.78;
          lookout(part, ordinal++);
          for (let i = -6; i <= 6; i++)
            box("966944", i * 0.23, 0.07, 0, 0.21, 0.14, 3);
        }
      }
    });
    const plants = marsh(world().land);
    const verge = littoral(world().land, plants);
    shapeCoast.warp(plants.positions);
    const { patches, distant } = margins(world(), zones, plants);
    for (const [id, far] of verge.distant) distant.set(id, far);
    undergrowth(world(),plants,shapeCoast.shift,patches,distant);
    if (plants.indices.length) {
      const normals: number[] = [];
      VertexData.ComputeNormals(plants.positions, plants.indices, normals);
      const mesh = new Mesh("marsh", scene);
      const { ends, ...geometry } = plants;
      Object.assign(new VertexData(), geometry, {
        normals,
        uvs: grainUV(geometry.positions),
      }).applyToMesh(mesh);
      cutReeds = blocks(mesh, ends, distant);
      mesh.parent = details;
      mesh.isPickable = false;
      mesh.material = reeds;
      mesh.receiveShadows = true;
    }
    if (waterTiles.length) {
      const bank = banks(groundTiles, true);
      shapeCoast.warp(bank.positions);
      const normals: number[] = [];
      VertexData.ComputeNormals(bank.positions, bank.indices, normals);
      const gravelMesh = new Mesh("gravel bank", scene);
      const {depth,...gravelData}=projectBank(bank,normals);
      Object.assign(new VertexData(),gravelData).applyToMesh(gravelMesh);
      const original=gravelData.colors;
      let bright: Float32Array|undefined;
      let active=false;
      tintBank=(on)=>{
        if(active===on)return;
        active=on;
        if(on)bright??=bankOptics(original,depth);
        gravelMesh.setVerticesData("color",on?bright!:original);
      };
      gravelMesh.parent = details;
      gravelMesh.isPickable = false;
      gravelMesh.receiveShadows = true;
      gravelMesh.material = soil;

      const cells = waterTiles.map((m) => m.metadata);
      const faces = waterTiles[0].getTotalIndices() / 3;
      const lake = Mesh.MergeMeshes(waterTiles, true, true)!;
      lake.name = "pondSurface";
      // Draw translucent water before the surface ripples and floating pellets.
      lake.alphaIndex = 5;
      lake.metadata = { cells, faces };
      if (cache) lake.renderingGroupId = 1;
      lake.parent = details;
      lake.isPickable = true;
      lake.receiveShadows = true;
    }
    if (shores.length) {
      // Preserve one complete index range per stone. Do not pass the same
      // mesh to the general round_merged frustum batches as well.
      let count = 0;
      const ends = shores.map((m) => (count += m.getTotalIndices()));
      const shore = Mesh.MergeMeshes(shores, true, true)!;
      shore.name = "shore rocks";
      cutShore = blocks(shore, ends);
      shore.parent = details;
      shore.isPickable = false;
      shore.receiveShadows = true;
    }
    const {
      ends,
      patches: litter,
      cells,
      ...cover
    } = meadow(world().land, zones, shapeCoast.shift, world().enrichment);
    if (ends.length) {
      const mesh = new Mesh("meadow", scene);
      Object.assign(new VertexData(), cover, {
        uvs2: shadeUV(cover.positions,sideOf(world())),
      }).applyToMesh(mesh);
      mesh.parent = details;
      mesh.material = leavesLow;
      const motion = (grassMotion = tread(cover.positions, ends, cells));
      mesh.setVerticesData("position", motion.live, true, 3);
      const buffer = mesh.getVertexBuffer("position")!;
      // Keep Babylon's full CPU mirror for context recovery. Upload only
      // dirty parcel ranges, never replace the array with a partial view.
      flushGrass = (now) =>
        motion.advance(now, (a, b) =>
          engine!.updateDynamicVertexBuffer(
            buffer.getBuffer()!,
            motion.live.subarray(a, b),
            a * 4,
          ),
        );
      if (cache) mesh.renderingGroupId = 1;
      mesh.isPickable = false;
      mesh.receiveShadows = true;
      cutMeadow = blocks(mesh, ends);
    }
    const litterPatches = patches.concat(litter);
    refreshShade = () =>
      groundShade.update(
        world().land,
        localTrees,
        litterPatches,
        zones,
        fringe,
        raining || scene.shadowsEnabled
          ? undefined
          : (c, trees) => projectSun(c, sun.direction, trees, beams),
      );
    refreshShade();
    const ground = terrain(groundTiles);
    const materials = { turf, bed, path: mat("857463") };
    for (const key of ["turf", "bed", "path"] as const) {
      const data = waterTiles.length
        ? contour(ground[key], shapeCoast.shift)
        : ground[key];
      if (!data.cells.length) continue;
      const plot = new Mesh("plot", scene);
      materials[key].ambientTexture = groundShade.texture;
      Object.assign(new VertexData(), data, {
        uvs2: shadeUV(data.positions,sideOf(world())),
      }).applyToMesh(plot);
      plot.metadata = data.cells;
      plot.material = materials[key];
      plot.parent = details;
      plot.receiveShadows = true;
    }
    const groups = new Map<string, Mesh[]>();
    for (const m of details.getChildMeshes() as Mesh[])
      if (m.name === "part") {
        const material = m.material as StandardMaterial;
        const key =
          (finishesByCode.get(material) ?? material).name +
          "-" +
          (m.parent?.metadata ?? "");
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key)!.push(m);
      }
    for (const m of details.getChildMeshes() as Mesh[]) {
      if (m.name === "nameboard") facilities.get(m.parent!.metadata)?.push(m);
    }
    for (const ms of groups.values()) {
      const tile = ms[0].parent?.metadata;
      const facility = facilities.get(tile);
      const kind = world().land[tile]?.type;
      let lower: number | undefined;
      if (kind === "禮品店" || kind === "茶屋" || kind === "觀景臺" || kind === "驛站") {
        const overhead = (part: Mesh) =>
          Number(part.position.y > 2.42 || part.scaling.y > 2.8 ||
            (kind === "禮品店" && part.position.z < -1 && part.position.y > 2));
        ms.sort((a, b) => overhead(a) - overhead(b));
        if (overhead(ms[ms.length - 1]))
          lower = ms.reduce(
            (n, m) => n + (overhead(m) ? 0 : m.getTotalIndices()),
            0,
          );
      }
      if (structures && (kind === "茶屋" || kind === "觀景臺")) {
        const boxes = structures.get(tile) ?? [];
        for (const piece of ms) {
          piece.computeWorldMatrix(true);
          const box = piece.getBoundingInfo().boundingBox;
          boxes.push([...box.minimumWorld.asArray(), ...box.maximumWorld.asArray()]);
        }
        structures.set(tile, boxes);
      }
      const finish = finishesByCode.get(ms[0].material as StandardMaterial);
      const spans = finish
        ? ms.map((part) => ({
            count: part.getTotalVertices(),
            tone: (part.material as StandardMaterial).diffuseColor,
          }))
        : undefined;
      const m = Mesh.MergeMeshes(ms, true, true)!;
      if (lower !== undefined) interiors.set(m, lower);
      if (finish && spans) {
        const colors = new Float32Array(m.getTotalVertices() * 4);
        let i = 0;
        for (const { count, tone } of spans)
          for (let j = 0; j < count; j++) {
            colors[i++] = tone.r / finish.diffuseColor.r;
            colors[i++] = tone.g / finish.diffuseColor.g;
            colors[i++] = tone.b / finish.diffuseColor.b;
            colors[i++] = 1;
          }
        m.setVerticesData("color", colors);
        m.material = finish;
      }
      m.parent = details;
      m.isPickable = false;
      m.receiveShadows = true;
      shadow.addShadowCaster(m);
      if (facility && world().land[tile]?.type === "觀景臺")
        m.metadata = { deck: tile };
      if(facility)m.metadata={...m.metadata,building:tile};
      facility?.push(m);
    }
    makeGrass(blades);
    cull.rebuild(
      world().land,
      details.getChildMeshes().filter((m) => m.parent === details) as Mesh[],
    );
  }
  rebuild();
  const { t: shade, ctx: ground } = surface("shade", 64);
  const dark = ground.createRadialGradient(32, 32, 0, 32, 32, 32);
  dark.addColorStop(0, "rgba(10,15,7,.77)");
  dark.addColorStop(1, "rgba(5,10,0,0)");
  ground.fillStyle = dark;
  ground.fillRect(0, 0, 64, 64);
  shade.hasAlpha = true;
  shade.update();
  const contact = mat("0e1709");
  contact.diffuseTexture = shade;
  contact.useAlphaFromDiffuseTexture = true;
  const hull = VertexData.CreateSphere({ segments: 1, diameter: 2 });
  const closeGrains = VertexData.CreateSphere({ segments: 5, diameter: 2 });
  const grains = mat("e3a358");
  const { t: ringMap, ctx: rings } = surface("surface tension", 128);
  // Bake broken specular crests and their darker troughs once. Vary
  // phase around the rim so the reflected light does not form a target.
  const ripples = rings.createImageData(128, 128);
  for (let i = 0; i < 128 * 128; i++) {
    const dx = (i % 128) - 63.5,
      dz = Math.floor(i / 128) - 63.5;
    const angle = Math.atan2(dz, dx);
    const radius = Math.hypot(dx, dz);
    if (radius < 18 || radius > 63) continue;
    const band = radius < 35 ? 27 : radius < 50 ? 43 : 56;
    const offset =
      radius -
      band -
      1.25 * Math.sin(4 * angle + band) -
      0.75 * Math.cos(9 * angle - band) -
      0.48 * Math.sin(17 * angle);
    const light =
      0.52 +
      0.26 * Math.cos(2 * angle + band) +
      0.15 * Math.cos(13 * angle) +
      0.07 * Math.sin(37 * angle + band);
    const crest = Math.exp(-0.65 * offset * offset);
    const trough = Math.exp(-0.28 * (offset + 2.2) ** 2);
    const alpha =
      light * (0.92 * crest + 0.56 * trough) * (band === 56 ? 0.72 : 1);
    const tint = crest / (crest + trough * 0.53);
    ripples.data.set(
      [21 + 230 * tint, 51 + 204 * tint, 52 + 203 * tint, 255 * alpha],
      4 * i,
    );
  }
  rings.putImageData(ripples, 0, 0);
  ringMap.hasAlpha = true;
  ringMap.update();
  const foam = mat("c1ebe1");
  foam.backFaceCulling = false;
  foam.disableLighting = true;
  foam.emissiveColor = new C(0.76, 0.96, 0.91);
  foam.alpha = 0.88;
  function bow(root: TransformNode) {
    const mesh = new Mesh("bow wave", scene);
    const positions = new Float32Array(wakeVertices * 3),
      colors = new Float32Array(wakeVertices * 4).fill(1);
    const geometry = new VertexData();
    geometry.positions = positions;
    geometry.colors = colors;
    geometry.indices = wakeIndices();
    geometry.applyToMesh(mesh, true);
    mesh.hasVertexAlpha = true;
    mesh.material = foam;
    mesh.alphaIndex = 11;
    mesh.isPickable = false;
    if (cache) mesh.renderingGroupId = 1;
    root.onDisposeObservable.add(() => mesh.dispose());
    return { mesh, positions, colors };
  }
  const glint = mat("daf5f4");
  glint.diffuseTexture = ringMap;
  glint.useAlphaFromDiffuseTexture = true;
  function makeRipple(root: TransformNode) {
    const mesh = M.CreateGround(
      "sip",
      { width: 1, height: 1, subdivisions: 8, updatable: true },
      scene,
    );
    mesh.material = glint;
    mesh.isPickable = false;
    mesh.alphaIndex = 12;
    if (cache) mesh.renderingGroupId = 1;
    root.onDisposeObservable.add(() => mesh.dispose());
    const pts = mesh.getVerticesData("position")!;
    return { mesh, pts };
  }
  // Only the coarse rigs are needed at the overview. Camera approach
  // requests additional detail. Failures retain a usable, animated animal.
  const pool = new RigPool(async (file) => {
    const url = __RIG_URLS__[file];
    if (!url) throw Error("缺少模型版本 " + file);
    const rig = await LoadAssetContainerAsync(url, scene);
    try {
      if (!rig.animationGroups[0] || !rig.skeletons.length)
        throw Error("動物骨架載入失敗 " + file);
      verifyClips(
        file,
        rig.animationGroups.map((g) => g.name),
      );
      lightRig(rig.materials);
      return rig;
    } catch (e) {
      rig.dispose();
      throw e;
    }
  });
  const libraries = pool.ready;
  const residents = () =>
    new Set(world().animals.map((a) => catalog[a.species].asset));
  const initial = residents();
  await pool.prime(initial, (n) =>
    progress("載入動物 · " + n + " / " + initial.size),
  );
  const active = new Set<string>();
  const pinned = new Set<string>();
  const absent = new Set<string>();
  const degraded = new Set<string>();
  function modelStatus() {
    return { missing: [...absent], failed: [...degraded] };
  }
  const lidMaterial = new StandardMaterial("orbital skin", scene);
  lidMaterial.backFaceCulling = false;
  lidMaterial.disableLighting = true;
  lidMaterial.emissiveColor = C.White();
  // Identical pedestrian shadows can share a draw. Animal shadows keep
  // private geometry for skeletal deformation and slope projection.
  const foot = M.CreateGround("pedestrian shadow", { width: 1.1, height: 0.92 }, scene);
  foot.material = contact;
  foot.alphaIndex = 4;
  foot.isVisible = false;
  foot.isPickable = false;
  if (cache) foot.renderingGroupId = 1;
  const drawShuttle = shuttleView(scene, !!cache, position);
  const drawBoat=boatView(scene,!!cache,position);
  const drawBalloon=balloonView(scene,!!cache,position);
  const drawCable = cableView(scene, !!cache, position);
  function actor(asset: string, id: number, lod: Level) {
    const binding = asset ? rigContract(asset) : undefined;
    const horse = binding?.family === "equid" || binding?.family === "cervid" || binding?.family === "bovid",
      fox = isDenMammal(binding?.species) ? binding.species : undefined;
    const animal = !!asset;
    const bird = binding?.domain === "飛行",
      swimmer = binding?.domain === "水生";
    const root = new TransformNode("actor", scene);
    const instance = animal
      ? libraries.get(asset + lod)!.instantiateModelsToScene()
      : null;
    if (instance) {
      instance.rootNodes[0].parent = root;
      ownMorphs(root, libraries.get(asset + lod)!.morphTargetManagers);
      for (const group of instance.animationGroups) {
        group.start(true);
        group.pause();
      }
    }
    root.metadata = { lod, id };
    const pose = instance ? null : visitor(root, id, lod === "", lod === "-far");
    if(animal||id<0)for(const part of root.getChildMeshes())part.metadata={...part.metadata,actorId:id};
    const bodyShadow = animal ? M.CreateGround("contact", {
      width: 4.6, height: 1.65, updatable: bird && lod !== "",
    }, scene) : undefined;
    if (bodyShadow) {
      bodyShadow.material = contact;
      bodyShadow.alphaIndex = 4;
    }
    const blob = bodyShadow ?? foot.createInstance("contact");
    blob.parent = root;
    blob.position.y = 0.018;
    let ration: Mesh | undefined;
    const grain = swimmer && lod === "" && isBenthos(binding!.species) ? closeGrains : hull;
    const pellets = swimmer
      ? pelletBatch(grain.positions!, grain.indices!)
      : undefined;
    if (pellets) {
      ration = new Mesh("floating feed", scene);
      const data = new VertexData();
      data.positions = pellets.positions;
      data.indices = pellets.indices;
      data.normals = new Float32Array(pellets.positions.length);
      for (let j = 0; j < data.normals.length; j += grain.normals!.length)
        data.normals.set(grain.normals!, j);
      data.applyToMesh(ration, true);
      ration.material = grains;
      ration.metadata = { recipient: id };
      ration.alphaIndex = 12;
      ration.isPickable = false;
      if (cache) ration.renderingGroupId = 1;
      ration.setEnabled(false);
      root.onDisposeObservable.add(() => ration?.dispose());
      blob.scaling.set(0.22, 1, 0.24);
      blob.visibility = 0.5;
    }
    let bite: ReturnType<typeof bitePose> | undefined;
    const runnerLength = isDromaeosaur(binding?.species) ? catalog[binding.species].length : 0;
    const crownLength = isBeakedGrazer(binding?.species) ? catalog[binding.species].length : 0;
    const shellLength = isTerrapin(binding?.species) ? catalog[binding.species].length : 0;
    if (shellLength) blob.scaling.set(shellLength*.22,1,shellLength*.49);
    if (bird) blob.scaling.set(0.2, 1, 0.29);
    if (instance && !swimmer && !horse && !bird) {
      const plant = plantDiet(binding?.species);
      const food = mouthful(
        scene,
        root,
        plant ? dryFeed : rationMaterial,
        !!cache,
        plant,
      );
      food.parent = null;
      food.metadata = { recipient: id };
      root.onDisposeObservable.add(() => food.dispose());
      bite = binding?.family==="elephant" ? trunkPose(instance.skeletons[0],food) : bitePose(
        instance.skeletons[0],
        asset === "sail" || !!fossilAsset(asset),
        food,
        fox ? burrows[fox].lip : undefined,
        shellLength,
        crownLength,
        runnerLength,
        isSauropod(binding?.species) ? sauropodModels[binding.species].neck : 0,
        isPrimate(binding?.species) ? ({臺灣獼猴:.3405,日本獼猴:.329,獅尾獼猴:.34925})[binding.species] : 0,
        binding?.species,
      );
    }
    blob.isPickable = false;
    if (cache)
      for (const part of root.getChildMeshes()) part.renderingGroupId = 1;
    shadow.addShadowCaster(root.getChildMeshes()[0]);
    return {
      root,
      asset,
      blob,
      bodyShadow,
      outlineMesh: swimmer || bird ? root.getChildMeshes().find(m=>m.skeleton) as Mesh : undefined,
      draped: false,
      shadePose: undefined as ReturnType<typeof groundShadow> | undefined,
      bite,
      alignBite: instance && binding && needsShoreBite(binding.species) ? shoreBite(instance.skeletons[0],binding.species) : undefined,
      feline: instance && fox && isFelid(fox) ? felineContact(instance.skeletons[0],burrows[fox].lip) : undefined,
      sip: undefined as ReturnType<typeof sipRig> | undefined,
      peck: undefined as ReturnType<typeof peckRig> | undefined,
      lids: undefined as ReturnType<typeof eyelids> | undefined,
      anchor: undefined as ReturnType<typeof headAnchor> | undefined,
      wake: undefined as ReturnType<typeof makeRipple> | undefined,
      bow: undefined as ReturnType<typeof bow> | undefined,
      ration,
      pellets,
      lip: undefined as ReturnType<typeof surfaceBite> | undefined,
      instance,
      pose,
      lod,
      reel: binding?.reel,
      phase: (id * 0.37) % 1,
      steer: steering(),
      gaze: instance ? followGaze() : undefined,
      blend: { action: -1, begin: 0, source: new Map() } as Blend,
      transfer: undefined as ReturnType<typeof bindTransfer> | undefined,
      cervical: undefined as ReturnType<typeof bindCervical> | undefined,
      ears: undefined as ReturnType<typeof bindEars> | undefined,
      stroke: undefined as ReturnType<typeof wingStroke> | undefined,
      playback: instance ? poseRig(instance.skeletons[0], bird) : undefined,
      chest: bird
        ? instance!.skeletons[0].bones
            .find((b) => b.name === "spine_1")
            ?.getTransformNode()
        : undefined,
      feet:
        instance && !swimmer
          ? instance.skeletons[0].bones
              .filter((b) =>
                fox && binding?.family!=="bear"
                  ? b.name.includes("_leg_tip_")
                  : horse
                    ? b.name.includes("_leg_leaf_")
                    : bird
                      ? /^Foot_[LR]$/.test(b.name)
                      : b.name.endsWith("Foot"),
              )
              .map((b) => b.getTransformNode()!)
              .filter(Boolean)
          : [],
      supports: new Map() as Supports,
      plant:
        instance && !swimmer && !bird && lod !== "-far"
          ? contactRig(instance.skeletons[0])
          : undefined,
      develop: undefined as ReturnType<typeof development> | undefined,
      coat: undefined as ReturnType<typeof coat> | undefined,
      fit: undefined as ReturnType<typeof proportions> | undefined,
      positioned: false,
    };
  }
  const initialPose = restoreMotion(world(), initialMotion);
  let pendingMotion = initialPose.saved;
  const actors = new Map<number, ReturnType<typeof actor>>();
  let scope: ReturnType<typeof deckScope> | undefined;
  cam.onAfterCheckInputsObservable.add(() => scope?.update());
  let windowEnd: 0 | -1 | 1 = 0;
  function board(end: -1 | 1) {
    windowEnd = end;
    cam.lowerRadiusLimit = 0.08;
    cam.panningSensibility = 0;
  }
  function carWindow(base: V, yaw: number, lift: boolean) {
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    const beta = lift ? 1.03 : 1.39;
    const forward = windowEnd * (lift ? 0.83 : 1.03);
    const right = lift ? 0.27 : 0.35;
    cam.alpha = -Math.PI / 2 - yaw + (windowEnd < 0 ? Math.PI : 0);
    cam.beta = beta;
    cam.radius = 0.25;
    cam.target.set(
      base.x + sin * forward + cos * right - Math.cos(cam.alpha) * 0.25 * Math.sin(beta),
      base.y + (lift ? 1.31 : 1.54) - 0.25 * Math.cos(beta),
      base.z + cos * forward - sin * right - Math.sin(cam.alpha) * 0.25 * Math.sin(beta),
    );
  }
  let follow = 0;
  let guidedYaw: number | undefined,
    side = 1;
  const guidedEye = new V();
  let overviewAspect = 0,
    overviewFit: ReturnType<typeof overview>;
  let autoRadius: number | undefined;
  let companion = 0,
    framePair: ReturnType<typeof pairCamera> | undefined;
  const normalFov = cam.fov;
  let cheek: ReturnType<typeof contactOrbit> | undefined;
  function focus(id = 0, peer = 0, face:boolean|"ventral" = false, group: boolean | "pond" = false) {
    windowEnd = 0;
    lens.stop();
    guidedYaw = undefined;
    overviewAspect = 0;
    inspected = undefined;
    amenityTarget = undefined;
    scope = undefined;
    cam.lowerBetaLimit = 0.08;
    cam.panningSensibility = 85;
    cam.fov = normalFov;
    close = false;underside=false;cam.minZ=.06;cam.upperRadiusLimit=sideOf(world())>15?560:76;
    cheek = undefined;
    const subject = world().animals.find((a) => a.id === id);
    school = group && subject ? shoal(world(), subject, group === "pond") : [];
    if (school.length < 3) school = [];
    inspectingPond = school.length > 0 && group === "pond";
    if (school.length) peer = school[1];
    companion =
      subject &&
      peer !== id &&
      world().animals.some(
        (a) => a.id === peer && (inspectingPond || a.species === subject.species ||
          (world().mixing?.mode==="風險管理" && predatorPair(subject.species,a.species))),
      )
        ? peer
        : 0;
    const greeting =
      subject?.contact?.peer === companion &&
      !subject.path.length &&
      !world().animals.find((a) => a.id === companion)?.path.length;
    // The largest member sets the safe lens margin even when following a smaller fish.
    const largest = inspectingPond && subject ? world().animals.reduce((best,a) =>
      school.includes(a.id) && catalog[a.species].length > catalog[best.species].length ? a : best, subject) : subject;
    framePair =
      largest && companion ? pairCamera(largest.species, greeting, world().animals.some(a=>a.id===companion && a.parents?.dam===id)) : undefined;
    cache?.invalidate();
    follow = id;
    for (const timber of ["795238", "554538"])
      mat(timber).alpha = id ? 0.12 : 1;
    const aquatic = world().animals.some(
      (a) => a.id === id && catalog[a.species].domain === "水生",
    );
    const amphibious = subject && catalog[subject.species].domain === "兩棲";
    // Bright gravel separates small, dark dorsal markings from the pond
    // floor. Restore normal water optics for portraits and the park view.
    const shallowView=school.length>=3 && subject && catalog[subject.species].length<=1;
    tintBank?.(!!shallowView);
    if(shallowView)bed.diffuseColor.copyFrom(clearBed);
    else bed.diffuseColor.copyFrom(bedTone);
    water.alpha = shallowView ? .19 : aquatic ? 0.26 : amphibious ? 0.39 : 0.64;
    const bird = subject && catalog[subject.species].domain === "飛行";
    const framing = subject
      ? Math.sqrt(growth(subject, world().time).scale)
      : 1;
    cam.lowerRadiusLimit =
      subject && (isDenMammal(subject.species) || isTerrapin(subject.species))
        ? 0.29 * framing
        : (aquatic ? 0.7 : bird ? 1.15 : 2) * framing;
    cam.upperBetaLimit = aquatic ? 1.06 : 1.49;
    // setTarget recomputes radius and angles from the old orbit. Clear
    // inertia first, then apply the canonical framing on every reset.
    cam.inertialAlphaOffset =
      cam.inertialBetaOffset =
      cam.inertialRadiusOffset =
        0;
    cam.inertialPanningX = cam.inertialPanningY = 0;
    // Reserve the lower left for the mobile dock. Keep the entrance touchable.
    if (!id) cam.target.set(engine!.getAspectRatio(cam)>1.45 ? -5 : 0, 0, -5);
    cam.radius = aquatic
      ? 1.32
      : bird
        ? 2.1 + catalog[subject!.species].length
        : id
          ? 5.3
          : 46;
    cam.radius *= framing;
    autoRadius = subject && !companion ? cam.radius : undefined;
    cam.beta = aquatic ? 0.78 : amphibious ? 0.98 : id ? 1.24 : 0.67;
    cam.alpha = id ? -1.6 : -1.35;
    if (id === -19 || id === -17 || id === -16 || id === -15 || id === -7 || id === -8 || id===-9) {
      // Approach from the park side, clear of the trees along the entrance.
      cam.alpha = 1.16;
      cam.radius = engine!.getAspectRatio(cam) < 0.85 ? 8.4 : 6.5;
      if(id===-17 && world().institute?.escort){
        const mode=equipment(world().institute!.escort!);
        if(mode!=="提箱"){cam.alpha=.58;cam.radius=(mode==="長軸車"?19:11)*(engine!.getAspectRatio(cam)<.85?1:.73);}
      }
      cam.beta = 0.92;
    }
    if (id === -4) {
      cam.radius = engine!.getAspectRatio(cam) < 0.85 ? 13.5 : 8.25;
      cam.beta = 0.96;
    }
    if(id===-13||id===-14){
      cam.alpha=-1.12;cam.beta=1.14;
      cam.radius=engine!.getAspectRatio(cam)<.85?9.4:5.65;
      if(id===-14)board(1);
    }
    if(id===-11||id===-12){
      cam.alpha=1.13;
      cam.beta=id===-11?1.36:.88;
      cam.radius=id===-11?17:5.6;
    }
    if (id === -5 || id === -6) {
      const lift = world().cable?.line;
      cam.alpha = (id===-5 ? -.46 : Math.PI-.46) - (lift?cableYaw(lift,position):0);
      cam.radius = engine!.getAspectRatio(cam) < .85 ? 9.8 : 6.25;
      cam.beta = 1.12;
    }
    if (id === -3) {
      const track = world().transport?.line?.track;
      cam.alpha = track && z(track[0])===z(track[1]) ? -2.04 : -0.47;
      cam.radius = engine!.getAspectRatio(cam) < 0.85 ? 9.8 : 5.8;
      cam.beta = 1.29;
    }
    const selected = actors.get(id)?.root;
    if (subject && selected && !companion) {
      cam.alpha = flank(
        selected.rotation.y,
        selected.position.x,
        selected.position.z,
      );
    }
    if (face && subject && !companion) {
      close = true;
      cheek = contactOrbit(cam.alpha, world().time);
      const shot = portrait(subject.species);
      cam.radius = shot.distance * framing * foxSize(subject.species);
      cam.lowerRadiusLimit = cam.radius * 0.64;
      cam.beta = shot.beta;
      if(face==="ventral"&&isBenthos(subject.species)){
        underside=true;cheek=undefined;
        cam.minZ=.014;cam.upperBetaLimit=2.97;cam.beta=2.67;
        cam.radius=.265*catalog[subject.species].length*framing;
        cam.lowerRadiusLimit=.52*cam.radius;cam.upperRadiusLimit=1.4*cam.radius;
      }
      autoRadius = undefined;
    }
    if (!id) {
      const fit = overview(
        world(),
        engine!.getAspectRatio(cam),
        cam.beta,
        normalFov,
      );
      if (fit) {
        cam.alpha = -Math.PI / 2;
        cam.target.set(fit.tx, 0, fit.tz);
        cam.radius = fit.radius;
        cam.fov = fit.fov;
      }
    }
  }
  let mockup: TransformNode | undefined;
  function previewHouse(tile?: number, house?: House) {
    if (mockup) {
      mockup.dispose();
      mockup = undefined;
      cache?.invalidate();
      focus();
    }
    if (tile === undefined || !house) return;
    focus();
    mockup = new TransformNode("tea-preview", scene);
    mockup.metadata = tile;
    const kit = new TransformNode("tea-kit", scene);
    kit.parent = mockup;
    teaHouse(kit, house, piece, sign);
    const finishes = new Map<string,Mesh[]>();
    for(const part of kit.getChildMeshes() as Mesh[]){
      const key=part.material!.name;
      const list=finishes.get(key)??[];
      list.push(part);
      finishes.set(key,list);
    }
    for(const parts of finishes.values()){
      const batch=Mesh.MergeMeshes(parts,true,true)!;
      batch.isPickable=false;
      batch.receiveShadows=true;
      batch.parent=mockup;
    }
    mockup.position.copyFrom(position(tile));
    cache?.invalidate();
    cam.target.copyFrom(position(tile)).y += 1.76;
    cam.radius = engine!.getAspectRatio(cam) < 0.85 ? 10.2 : 7.65;
    cam.alpha = -Math.PI / 2 - (house.turn * Math.PI) / 2 + 0.48;
    cam.beta = 1.27;
  }
  function visitSite(tile: number, front = false, shop?:number) {
    focus();
    cam.target.copyFrom(position(tile));
    const type = world().land[tile].type;
    if(shop!==undefined){
      const wing=world().land[shop].rear!;
      cam.target.copyFrom(position(wing));
      cam.target.y+=.82;
      cam.alpha=Math.atan2(z(tile)-z(wing),x(tile)-x(wing))-.36;
      cam.beta=1.06;
      cam.radius=engine!.getAspectRatio(cam)<.8?12:8.4;
      return;
    }
    if(type==="入口"&&world().depot&&front){cam.target.z-=2.56;cam.target.y+=1.25;cam.alpha=1.06;cam.beta=1.14;cam.radius=engine!.getAspectRatio(cam)<.8?11:6.5;return;}
    const sluice=world().watch?.sluice;
    if(sluice?.door===tile){
      cam.target.y+=.64;
      cam.beta=.89;
      cam.alpha=z(sluice.inside)===z(tile)?1.04:-.52;
      cam.radius=engine!.getAspectRatio(cam)<.8?14:9.3;
      return;
    }
    const bridge=underBridge(world(),tile);
    if(bridge){
      const a=position(bridge.from),b=position(bridge.to);
      cam.target.set(a.x+deckX,a.y+1.83,(a.z+b.z)*.5);
      cam.alpha=-2.89;cam.beta=0.87;
      cam.radius=(b.z-a.z+4.2)/Math.min(1.45,engine!.getAspectRatio(cam)*.78);
      return;
    }
    if(world().canopy?.sites[tile]){
      amenityTarget=tile;cam.target.y+=1.68;
      cam.radius=engine!.getAspectRatio(cam)<.8?9.5:6.4;
      cam.beta=1.32;cam.alpha=-1.91;
      return;
    }
    if(world().vet?.clinic?.site===tile||world().amenities?.sites[tile]||world().shelters?.sites[tile]){
      amenityTarget=tile;
      cam.target.y+=1.4;cam.radius=engine!.getAspectRatio(cam)<.8?10:6.8;
      cam.beta=1.28;cam.alpha=-1.82;
      const lot=world().shelters?.sites[tile]?.lot;
      if(lot!==undefined){
        amenityTarget=lot;
        cam.target.copyFrom(position(lot));cam.target.y+=1.38;
        cam.alpha=Math.atan2(z(tile)-z(lot),x(tile)-x(lot))-.15;
        cam.beta=1.39;
      }
      if(world().amenities?.sites[tile]?.kind==="鮮果攤"){cam.beta=1.53;cam.alpha=-1.47;}
    } else if (world().inns?.sites[tile]) {
      cam.target.y += 2.49;
      cam.radius = engine!.getAspectRatio(cam)<.8 ? 10.3 : 8.6;
      cam.beta = 1.41;
      cam.alpha = -1.82;
    } else if (type === "禮品店") {
      if (!front) inspected = tile;
      cam.target.y += front ? 1.55 : 1.05;
      cam.radius = engine!.getAspectRatio(cam) < .8 ? 11.5 : 5.6;
      cam.beta = front ? 1.31 : .86;
      cam.alpha = (front ? -1.84 : -1.02) - (world().land[tile].house?.turn ?? 0)*Math.PI/2;
    } else if (type === "茶屋" || type === "觀景臺" || (type === "驛站" && world().land[tile].house)) {
      inspected = tile;
      cam.radius = engine!.getAspectRatio(cam) < 0.8 ? 9 : 6.6;
      cam.beta = 0.59;
      cam.alpha =
        type !== "觀景臺"
          ? -Math.PI / 2 -
            teaSide(world(), tile) * 0.35 -
            ((world().land[tile].house?.turn ?? 0) * Math.PI) / 2
          : -1.95;
    } else {
      cam.radius = 11;
      cam.beta = 0.79;
    }
  }
  function atDeck(tile: number) {
    focus();
    const w = world();
    const origin = position(tile);
    const candidates = w.land.flatMap((c, p) =>
      c.type === "食臺" || c.type === "池塘" ? [position(p)] : [],
    );
    candidates.sort(
      (a, b) => V.DistanceSquared(origin, a) - V.DistanceSquared(origin, b),
    );
    cam.lowerRadiusLimit = 0.05;
    cam.upperBetaLimit = 2.74;
    cam.panningSensibility = 0;
    scope = deckScope(
      cam,
      tile,
      origin,
      candidates[0] ?? origin.add(new V(0, 0, 8)),
    );
    scope.select(w);
    for (const timber of ["795238", "554538"]) mat(timber).alpha = 0.12;
    water.alpha = 0.32;
  }
  function pickPlot(px: number, py: number) {
    if (scope) return;
    const inspect = browse();
    const hit = scene.pick(
      px,
      py,
      (m) =>
        m.name === "plot" ||
        m.name === "pondSurface" ||
        (inspect && m.isVisible && m.isEnabled() && (m.metadata?.deck !== undefined || m.metadata?.actorId !== undefined || m.metadata?.building !== undefined)),
    );
    if (hit.pickedMesh?.metadata?.actorId !== undefined && inspectActor)
      return inspectActor(hit.pickedMesh.metadata.actorId);
    if (hit.pickedMesh?.metadata?.building !== undefined)
      return select(hit.pickedMesh.metadata.building);
    if (hit.pickedMesh?.metadata?.deck !== undefined)
      return select(hit.pickedMesh.metadata.deck);
    if (hit.pickedMesh?.name === "pondSurface") {
      const { cells, faces } = hit.pickedMesh.metadata;
      return select(cells[Math.floor(hit.faceId / faces)]);
    }
    if (hit.pickedMesh)
      select(hit.pickedMesh.metadata[Math.floor(hit.faceId / 2)]);
  }
  bindTouch(canvas, cam, pickPlot, () => !!follow || !!scope);
  let down: PointerEvent | undefined;
  canvas.addEventListener(
    "pointerdown",
    (e) => (down = e.isPrimary ? e : undefined),
  );
  canvas.addEventListener("pointercancel", () => (down = undefined));
  canvas.addEventListener("pointerup", (e) => {
    if (
      down &&
      Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) < 7
    ) {
      pickPlot(scene.pointerX, scene.pointerY);
    }
    down = undefined;
  });
  // Preview and timed park rain share the same lighting and particle pass.
  const drops = M.CreateLineSystem(
    "rain",
    {
      lines: Array.from({ length: 1800 }, () => {
        const start = new V(rand() * 42 - 21, rand() * 14, rand() * 42 - 21);
        return [start, start.add(new V(-0.07, 0.46, 0))];
      }),
    },
    scene,
  );
  if (cache) drops.renderingGroupId = 1;
  drops.color = new C(0.74, 0.82, 0.91);
  drops.alpha = 0.42;
  drops.isPickable = false;
  drops.setEnabled(false);

  let lastSky = "",
    mist = false,
    snow: typeof drops | undefined;
  let leafPhase = "";
  const springOak = foliage.diffuseColor.clone(), springFir = evergreen.diffuseColor.clone();
  function season(w: World, fraction: number, reduced:boolean) {
    if (!w.climate && !lastSky && !pack.depth) return;
    const depth = Math.floor((w.climate?.snow ?? 0)/10)/60;
    if (pack.depth !== depth) {
      pack.depth = forestPack.depth = depth;
      oakSnow.depth = depth * 0.9;
      firSnow.depth = depth;
      cache?.invalidate();
    }
    const info = w.climate && skyAt(w.climate, w.time);
    const phase = w.climate ? w.climate.region + "/" + Math.floor(w.time%7200/10) : "";
    if(phase !== leafPhase){
      leafPhase = phase;
      cache?.invalidate();
      if(w.climate){
        const tone=canopy(w.climate.region,w.time-w.time%10);
        foliage.diffuseColor.fromArray(tone.oak);
        evergreen.diffuseColor.fromArray(tone.fir);
      }else{
        foliage.diffuseColor.copyFrom(springOak);
        evergreen.diffuseColor.copyFrom(springFir);
      }
    }
    for(const [site,tree] of localTrees){
      const lean=info&&!cache&&!reduced?sway(w.time+fraction,site,info.wind):0;
      tree.rotation.z = lean*Math.cos(tree.rotation.y);
      tree.rotation.x = -lean*Math.sin(tree.rotation.y);
    }
    autumn.draw(w, fraction, info?.wind ?? 0, reduced);
    const flakes = info?.weather === "降雪" && !raining;
    const id = info ? [info.light, info.weather, raining].join("/") : "";
    if (lastSky !== id) {
      lastSky = id;
      cache?.invalidate();
      mist = info?.weather === "晨霧";
      const night = info?.light === "夜間";
      dusk = info?.light === "夕照" || info?.light === "晨曦";
      updateSky();
      paintSky(dusk, raining || flakes, night);
      sun.direction.set(dusk ? 0.64 : 0.53, dusk ? -0.35 : -1, 0.44);
      if (!scene.shadowsEnabled && !raining) refreshShade();
      sun.diffuse = night
        ? new C(0.54, 0.68, 1)
        : dusk
          ? new C(1, 0.49, 0.19)
          : new C(1, 0.88, 0.68);
      sun.intensity = night ? 0.48 : raining || flakes ? 0.52 : 1.44;
      sky.intensity = night ? 0.36 : dusk ? 0.45 : 0.74;
      if (night) {
        scene.environmentIntensity = 0.15;
        scene.fogColor = new C(0.13, 0.2, 0.31);
        scene.clearColor = Color4.FromColor3(scene.fogColor);
      }
      if (flakes && !snow) {
        const lines = Array.from({ length: 950 }, (_, i) => {
          const a = new V(
            Math.sin(78 * i) * 19,
            (i * 1.618) % 14,
            Math.sin(i * 39.72) * 19,
          );
          return [a, a.add(new V(0.02, 0.052, 0.02))];
        });
        snow = M.CreateLineSystem("snowfall", { lines }, scene);
        snow.isPickable = false;
        snow.alpha = 0.82;
        if (cache) snow.renderingGroupId = 1;
      }
      snow?.setEnabled(flakes);
    }
    if (flakes && snow && info) {
      const t = w.time + fraction;
      snow.position.set(
        cam.target.x + (Math.sin(t * 0.036) * info.wind) / 10,
        -((t * 0.105) % 5),
        cam.target.z,
      );
    }
  }
  function weather(wet = !raining) {
    if (wet === raining) return raining;
    cache?.invalidate();
    raining = wet;
    paintSky(dusk, raining);
    refreshShade();
    drops.setEnabled(raining);
    sun.intensity = raining ? 0.52 : 1.44;
    updateSky();
    return raining;
  }

  function updateSky() {
    scene.fogColor = raining
      ? dusk
        ? new C(0.6, 0.45, 0.44)
        : new C(0.59, 0.67, 0.7)
      : dusk
        ? new C(0.98, 0.61, 0.42)
        : new C(0.78, 0.86, 0.84);
    scene.clearColor = Color4.FromColor3(scene.fogColor);
    // Match ambient exposure without adding light variants to the small lid mesh.
    lidMaterial.emissiveColor
      .set(dusk ? 0.83 : 1, dusk ? 0.65 : 1, dusk ? 0.53 : 1)
      .scaleInPlace(raining ? 0.77 : 1);
    waterGlint.leftColor
      .set(dusk ? 0.26 : 0.21, dusk ? 0.14 : 0.26, dusk ? 0.075 : 0.3)
      .scaleInPlace(raining ? 0.62 : 1);
    scene.environmentIntensity = (dusk ? 0.21 : 0.44) * (raining ? 0.72 : 1);
  }
  function light() {
    cache?.invalidate();
    dusk = !dusk;
    updateSky();
    paintSky(dusk, raining);
    sun.direction = new V(dusk ? 0.64 : 0.53, dusk ? -0.35 : -1, 0.44);
    if (!scene.shadowsEnabled && !raining) refreshShade();
    sun.diffuse = dusk ? new C(1, 0.49, 0.19) : new C(1, 0.88, 0.68);
    sky.intensity = dusk ? 0.45 : 0.74;
  }
  // Run with the camera’s current frustum, before software scenery can be reused.
  // Shadow casters outside the viewport still matter in high quality modes.
  let trimPlants: (() => void) | undefined;
  scene.onBeforeCameraRenderObservable.add(
    (camera) => {
      if (camera === cam) trimPlants?.();
    },
    -1,
    true,
  );
  const drawInstitute=fieldStation(scene,!!cache,position);
  const drawDepot=depotView(scene,!!cache,position);
  const drawCourier = circuitView(scene,!!cache);
  const drawCart = circuitView(scene,!!cache);
  const drawEnrichment = enrichmentView(scene, !!cache, position, contact);
  const drawRunoff = runoffView(scene, !!cache);
  function draw(
    rate: number,
    fraction: number,
    portraitPanel = false,
    sidePanel = 0,
    rightRail = 0,
    shot?: Shot,
    reduced=false,
  ) {
    let pairSpread = 0;
    const w = world(),
      seen = new Set<number>();
    if (gap !== openBreach(w)) rebuild();
    season(w, fraction,reduced);
    drawRunoff(w);
    drawEnrichment(w, fraction);
    active.clear();
    pinned.clear();
    absent.clear();
    degraded.clear();
    scope?.sync(w);
    const line = w.transport?.line;
    const bus = drawShuttle(
      line,
      line ? travelPhase(line, fraction, slowTransit(w, w.time + 1)) : fraction,
    );
    const boat=drawBoat(w.boat?.line,fraction);
    if(follow===-13||follow===-14){
      if(!boat)focus();
      else if(follow===-14)carWindow(boat.center,boat.yaw,false);
      else cam.target.copyFrom(boat.center.add(new V(0,.91,0)));
    }
    const balloon=drawBalloon(w.balloon?.line,fraction);
    if(follow===-11||follow===-12){
      if(balloon)cam.target.copyFrom(balloon.center.add(new V(0,follow===-11?4.4:1.05,0)));
      else focus();
    }
    const gondola = w.cable?.line;
    const lift = drawCable(gondola, gondola ? travelPhase(gondola, fraction) : fraction);
    if (follow===-5||follow===-6){
      if (lift && gondola) {
        const seat = lift.cars[follow === -5 ? 0 : 1].position;
        if (windowEnd) carWindow(seat, cableYaw(gondola, position), true);
        else cam.target.copyFrom(seat.add(new V(0,1.05,0)));
      }
      else focus();
    }
    if (follow === -3) {
      if (bus && windowEnd) carWindow(bus.position, bus.yaw, false);
      else if (bus) cam.target.copyFrom(bus.position.add(new V(0, 1, 0)));
      else focus();
    }
    if (shot && !shot.id) {
      // The tour blocks construction. Only orientation changes can alter the fit.
      const ratio = engine!.getAspectRatio(cam);
      if (overviewAspect !== ratio) {
        overviewFit = overview(w, ratio, 0.67, normalFov);
        overviewAspect = ratio;
      }
      const fit = overviewFit;
      cam.alpha = -Math.PI / 2 + shot.azimuth;
      cam.beta = 0.67;
      cam.target.set(fit?.tx ?? 0, 0, fit?.tz ?? -3);
      cam.fov = fit?.fov ?? normalFov;
      cam.radius = Math.min(
        cam.upperRadiusLimit??76,
        (fit?.radius ?? 46) * (1 + 0.08 * (1 - shot.approach)),
      );
    }
    const { subjects, watchers } = audience(w);
    const reserved = new Set<number>();
    const colors = displays(w);
    const partners = new Map<number, World["animals"][number]>();
    nextFeeds.clear();
    for (const a of w.animals) {
      if (mixed.size) {
        const tray=approachingTray(w,a);
        if (tray!==undefined && mixed.has(tray) && (!nextFeeds.has(tray) || a.p===tray))
          nextFeeds.set(tray,feedFor(a.species));
      }
      active.add(catalog[a.species].asset);
      reserved.add(a.p);
      if (a.contact) partners.set(a.id, a);
      if (a.passage) for (let i = 0; i < held(a); i++) reserved.add(a.path[i]);
      else if (a.t > 0) reserved.add(a.path[0]);
    }
    // Retire actors before their shared containers, even for live edits.
    if (!pool.matches(active)) {
      for (const [id, visual] of actors) {
        if (visual.instance && !active.has(visual.asset)) {
          visual.instance.dispose();
          visual.root.dispose();
          actors.delete(id);
        }
      }
      pool.retain(active);
    }
    for (const asset of active) pool.request(asset + "-far");
    if (w.depot?.courier) {
      const c=w.depot.courier;
      reserved.add(c.p);
      if(c.t)reserved.add(c.path[0]);
    }
    if (w.keeper) {
      reserved.add(w.keeper.p);
      if (w.keeper.t > 0) reserved.add(w.keeper.path[0]);
    }
    if (w.vet) {
      reserved.add(w.vet.staff.p);
      if (w.vet.staff.t) reserved.add(w.vet.staff.path[0]);
    }
    for (const [p, serve] of portions)
      serve(w.land[p].stock, !!w.land[p].share, nextFeeds.get(p));
    if(updateSluice && w.watch?.sluice){
      const d=w.watch.sluice.door;
      updateSluice(w,cam.radius<13 && w.watch.incident?.door===d && follow===w.watch.incident.id &&
        V.DistanceSquared(cam.target,position(d))<14);
    }
    for (const [p, panel] of doors) {
      const k = w.keeper;
      const t = k?.path.length ? Math.min(1, k.t + fraction * keeperPace(k)) : 0;
      const doctor = w.vet?.staff;
      const step = doctor?.path.length
        ? Math.min(1, doctor.t + fraction * keeperSpeed)
        : 0;
      const proximity = Math.max(
        k?.p === p ? 1 - t : k?.path[0] === p ? t : 0,
        doctor?.p === p ? 1 - step : doctor?.path[0] === p ? step : 0,
      );
      const fault = w.watch?.incident;
      panel.position.x =
        fault?.door === p && fault.stage !== "返回"
          ? 1.63
          : 1.63 * Math.min(1, proximity * 1.6);
    }
    for (const a of [
      ...w.animals,
      ...w.guests,
      ...(w.depot?.courier ? [w.depot.courier] : []),
      ...(w.keeper ? [w.keeper] : []),
      ...(w.watch ? [w.watch.officer] : []),
      ...(w.vet ? [w.vet.staff] : []),
      ...(w.institute?.escort ? [w.institute.escort] : []),
      ...(w.vet?.clinic?.hatch?.staff ? [w.vet.clinic.hatch.staff] : []),
      ...(w.personnel ? [w.personnel.staff] : []),
      ...(w.personnel?.partner ? [w.personnel.partner.staff] : []),
      ...(w.cleaning?.staff ? [w.cleaning.staff] : []),
      ...(w.docent ? [w.docent.staff] : []),
      ...(w.amenities?.vendor ? [w.amenities.vendor.staff] : []),
    ]) {
      seen.add(a.id);
      const animal = "species" in a;
      const previous = actors.get(a.id);
      const to = a.path[0] ?? a.p,
        dir = position(to).subtract(position(a.p));
      // A planned route is not motion while the next cell is occupied.
      const waiting =
        animal &&
        !a.passage &&
        a.t === 0 &&
        a.path.length > 0 &&
        reserved.has(to);
      let progress =
        a.path.length && !waiting
          ? Math.min(
              1,
              a.t +
                fraction *
                  (animal
                    ? pace(a, catalog[a.species].speed) / 10
                    : "job" in a
                      ? a.id===-19 ? courierSpeed : a.id===-17 ? escortPace(w.institute!.escort!) : a.id===-1 && w.keeper ? keeperPace(w.keeper) : keeperSpeed
                      : 0.065),
            )
          : 0;
      // The logical destination is the food cell. At the edge of that
      // cell the snout, not the belly, should reach the serving surface.
      const origin = position(a.p),
        destination = position(to);
      const primate = animal && isPrimate(a.species);
      const longNeck = animal && isSauropod(a.species) ? sauropodModels[a.species].reach : 0;
      const elephant = animal && isElephant(a.species);
      const horse = animal && isGrazer(a.species),
        fox = animal && isDenMammal(a.species);
      const bird = animal && catalog[a.species].domain === "飛行";
      const runner=animal && isDromaeosaur(a.species) ? catalog[a.species].length : 0;
      const crown=animal && isBeakedGrazer(a.species) ? catalog[a.species].length : 0;
      const shell=animal && isTerrapin(a.species) ? catalog[a.species].length : 0;
      const age =
        animal && (a.rearedSince !== undefined || a.parents?.traits)
          ? growth(a, w.time + fraction)
          : null;
      const size =
          (age?.scale ?? 1) *
          (animal
            ? fossilSize(a.species) * crocodileScale(a.species) * foxSize(a.species) * deerSize(a.species)
            : 1),
        young = age?.young ?? 0;
      let drinkBank: number | undefined;
      let terrace: ReturnType<typeof terraceStance> | undefined;
      const naturalReach =
        (primate ? .343 : longNeck ? longNeck : elephant ? 2.725 : runner ? runner*.38 : crown ? crown*.4 : shell ? shell*.494 : horse ? 0.99 : bird ? catalog[a.species].length * 0.42 : 1.38) *
        size *
        (1 + 0.08 * young);
      const reachTray = animal && isFelid(a.species) ? felineReach(size,young) : animal && isHadrosaur(a.species)
        ? billApproach(naturalReach, cellPitch)
        : naturalReach;
      let clearance: ReturnType<typeof trayClearance>;
      let feedingDirection: V | undefined;
      let stepping = false,
        pitch = 0;
      if (animal) {
        if (w.land[a.p].type === "食臺") {
          const approach =
            a.arrivalFrom === undefined
              ? new V(1, 0, 0)
              : origin.subtract(position(a.arrivalFrom));
          approach.y = 0;
          feedingDirection = approach.normalize();
          clearance = trayClearance(w, a, fraction, reserved);
          if (clearance) {
            const cos = Math.cos(clearance.angle),
              sin = Math.sin(clearance.angle);
            feedingDirection = new V(
              feedingDirection.x * cos + feedingDirection.z * sin,
              0,
              feedingDirection.z * cos - feedingDirection.x * sin,
            );
          }
          origin.subtractInPlace(feedingDirection.scale(reachTray));
        }
        if (to !== a.p && w.land[to].type === "食臺") {
          const approach = new V(dir.x, 0, dir.z).normalize();
          destination.subtractInPlace(approach.scale(reachTray));
        }
      }
      const aquatic = animal && catalog[a.species].domain === "水生";
      const basking = animal && a.action === "岸邊曬背" && a.timer > 0;
      const playing = animal && !basking && playAction(w.enrichment?.[a.p], a);
      const resume = animal && !previous ? pendingMotion.get(a.id) : undefined;
      const steer = previous?.steer ?? steering(resume?.turn);
      const prevTime = primate ? steer.snapshot()?.last : undefined;
      const jumped = prevTime !== undefined && (w.time + fraction - prevTime > 3 || w.time + fraction < prevTime);
      const crossing=bird ? rescueFlight(w,a) : undefined;
      const through = animal && !bird && w.watch?.incident?.id === a.id &&
        a.p === w.watch.incident.door && a.path.length === 1 &&
        (w.watch.incident.stage === "越界" || w.watch.incident.stage === "引導");
      const alertPair = animal && (a.action==="伏低觀察" || a.action==="追逐" || a.action==="警戒")
        ? w.mixing?.alerts.find(e=>e.hunter===a.id || e.target===a.id) : undefined;
      const rival = alertPair && w.animals.find(b=>b.id===(alertPair.hunter===a.id?alertPair.target:alertPair.hunter));
      const rescue = w.watch?.incident;
      // A long tail cannot sweep around within the three-metre isolation tile.
      // Back through a straight opening, keeping the outward heading on reload.
      const backing = animal && !aquatic && !bird && rescue?.id === a.id &&
        catalog[a.species].length > 5 && rescue.inside + rescue.outside === 2 * rescue.door &&
        (rescue.stage === "隔離" || rescue.stage === "引導" || rescue.stage === "檢修");
      let yaw = 0,
        turn = 0,
        bend = 0;
      if (animal) {
        let facing = a.path.length
          ? destination.subtract(origin)
          : feedingDirection;
        if (rival && !a.path.length) facing=position(rival.p).subtract(origin);
        if (playing) facing = new V(-1, 0, 1);
        if (!a.path.length && a.mealSource !== undefined)
          facing = position(a.mealSource).subtract(origin);
        if (a.action === "飲水" && !a.path.length) {
          const land = runner || crown || fox || horse || bird || synapsid(a.species);
          const candidates = near(a.p, w).filter(
            (p) =>
              w.land[p].type === "池塘" &&
              Math.abs(w.land[p].h - w.land[a.p].h) <= (land && !fox && !primate && !longNeck && !elephant ? 1 : 0),
          );
          const bank =
            candidates.find((p) => w.land[p].h === w.land[a.p].h) ??
            candidates[0];
          drinkBank = bank;
          const at = position(a.p);
          const toward =
            bank === undefined ? new V(1, 0, 1) : position(bank).subtract(at);
          toward.y = 0;
          facing = toward.normalize();
          const time = 30 - a.timer + fraction;
          const stance = ease(time / 8) * ease((30 - time) / 8);
          if (land && bank !== undefined) {
            const rise = w.land[bank].h - w.land[a.p].h;
            if (rise && isPermian(a.species))
              terrace = terraceStance(
                size,
                rise,
                time,
                rise < 0 && w.land[a.p].type === "草地"
                  ? position(bank).y + 0.019
                  : undefined,
              );
            const edge = at.add(
              facing.scale(
                primate ? 1.79-.343*size : longNeck ? 1.79-longNeck*size : elephant ? 1.79-2.891*size : runner ? 1.79-.34*runner*size : crown ? 1.79-.367*crown*size : fox
                  ? 1.81 - 1.26 * size
                  : terrace
                    ? terrace.distance
                    : horse
                      ? 1.01 + 0.8 * (1 - size)
                      : bird
                        ? shoreStance(a.species, size)
                        : (rise < 0 ? 0.85 : rise > 0 ? 0.51 : 0.54) +
                          0.95 * (1 - size),
              ),
            );
            const sip = ease((time - 8) / 3.8) * ease((22 - time) / 4);
            pitch = terrace
              ? 0
              : rise > 0
                ? 0.47 * ease(time / 5) * ease((30 - time) / 5) + 0.13 * sip
                : rise < 0
                  ? -0.75 * sip
                  : 0;
            V.LerpToRef(origin, edge, stance, origin);
            stepping = time < 8 || time > 22;
          }
        }
        if (!facing && !previous && !resume && a.arrivalFrom !== undefined)
          facing = position(a.p).subtract(position(a.arrivalFrom));
        if (backing) facing = position(rescue.outside).subtract(position(rescue.door));
        const result = steer(
          w.time + fraction,
          a.climb ? Math.PI : facing ? Math.atan2(-facing.z, facing.x) + Math.PI : undefined,
          // A skipped frame may first show an animal at the gate. It
          // already travelled one full tile in the current direction.
          crossing === 1 || through ? 1 : progress,
          aquatic || bird,
          pace(a, catalog[a.species].speed),
        );
        yaw = result.heading;
        if(a.climb) {
          // Finish the turn before the palms carry weight. A paused save or a
          // skipped render may first show the animal halfway up the column.
          yaw += angleDelta(yaw, Math.PI) * ease((a.climb.elapsed + fraction) / 8);
        }
        if (clearance && !a.path.length && a.action !== "飲水") {
          // The approach is already eased. Do not lag the head behind the pivot.
          yaw = Math.atan2(-feedingDirection!.z, feedingDirection!.x) + Math.PI;
          stepping = clearance.stepping;
        }
        turn = result.turn;
        bend = result.bend;
        if (backing) {
          yaw = Math.atan2(-facing!.z, facing!.x) + Math.PI;
          turn = bend = 0;
        } else if (!aquatic && !bird && rescue?.id === a.id &&
            (rescue.stage === "隔離" || rescue.stage === "引導")) {
          // Pivot on the outside tile while the officer guides the animal.
          // Reconstruct from the incident even after a skipped frame or reload.
          const back = position(rescue.door).subtract(position(rescue.outside));
          const t = rescue.stage === "隔離"
            ? Math.min(1, (rescue.work + (rescue.work ? fraction : 0)) / rescueTicks(w))
            : 1;
          yaw = Math.atan2(-back.z, back.x) + Math.PI * ease(t);
          stepping = t > 0 && t < 1;
          turn = previous ? angleDelta(previous.root.rotation.y, yaw) : 0;
          bend = 0;
        } else if(crossing===undefined && !through) progress = result.travel;
      }
      const arc = crossing!==undefined ? flightArc(progress,2,crossing) :
        bird &&
        !waiting &&
        !stepping &&
        flightSegment(w,a)
          ? flightArc(progress, a.passage?.length, a.passage?.crossed)
          : undefined;
      const current = V.Lerp(
        origin,
        a.path.length ? destination : origin,
        arc?.travel ?? progress,
      );

      const podPeer = animal && isCetacean(a.species) && a.contact ? partners.get(a.contact.peer) : undefined;
      const podPose = animal && podPeer ? podCare(a,podPeer,w.time+fraction,yaw) : undefined;
      if (podPose) {
        current.x += podPose.dx;
        current.z += podPose.dz;
        yaw = podPose.yaw;
      }
      const relativeFox=fox && animal && a.contact ? partners.get(a.contact.peer) : undefined;
      const nursingPose=animal && relativeFox ? foxCare(w,a,relativeFox,w.time+fraction,yaw) : undefined;
      if(nursingPose){
        current.x+=nursingPose.dx;
        current.z+=nursingPose.dz;
        yaw=nursingPose.yaw;
        stepping=nursingPose.step;
      }
      if (!animal && (w.land[a.p].span || w.land[to].span))
        current.y+=deckRise(w,w.land[a.p].span?a.p:to,current.x,current.z);
      const slope =
        animal &&
        !bird &&
        !aquatic &&
        (terrace?.lowWater !== undefined || grade(w.land, a.p, to));
      const hillside =
        animal &&
        arc &&
        (a.passage?.crest !== undefined || origin.y !== destination.y);
      const ground =
        slope || hillside
          ? (x: number, z: number) => soilHeight(w.land, x, z)
          : undefined;
      let incline = 0;
      if (slope && ground) {
        // The forward axis of the imported terrestrial rigs is local -X.
        const span = (primate ? .144 : longNeck ? 1.061 : elephant ? 1.19 : shell ? shell*.2 : horse ? 0.64 : 0.52) * size;
        const dx = span * Math.cos(yaw),
          dz = -span * Math.sin(yaw);
        const front = ground(current.x - dx, current.z - dz),
          back = ground(current.x + dx, current.z + dz);
        current.y = (front + back) / 2;
        incline = Math.atan2(back - front, 2 * span);
      }
      let meal: ReturnType<typeof biteStance> | undefined;
      if (
        animal &&
        !aquatic &&
        !bird &&
        !horse &&
        a.action === "進食" &&
        !a.path.length
      ) {
        meal = isFelid(a.species) ? {dx:0,dz:0,weight:0,turn:0,pitch:0} : biteStance(
          a.mealPortion ?? w.land[a.p].stock,
          yaw,
          reachTray,
          size,
          young,
          synapsid(a.species),
          35 - a.timer + fraction,
          fox,
          shell,
          crown,
          runner,
        );
        yaw += meal.bodyTurn ?? 0;
        current.x += meal.dx * meal.weight;
        current.z += meal.dz * meal.weight;
      }
      if(animal && (primate||longNeck||elephant) && a.action==="進食" && !a.path.length){
        const slot=traySlot(a.mealPortion ?? w.land[a.p].stock);
        const weight=ease((35-a.timer+fraction)/8)*ease((a.timer-fraction)/8);
        const reach=(primate ? .343 : longNeck || 2.891)*size-reachTray;
        current.x+=weight*(slot.x+Math.cos(yaw)*reach);
        current.z+=weight*(slot.z-Math.sin(yaw)*reach);
      }
      let footwork: number | undefined;
      if (bird && a.action === "進食" && !a.path.length) {
        const t = 35 - a.timer + fraction;
        const weight = ease(t / 9) * ease((35 - t) / 8);
        const c = catalog[a.species];
        if ("span" in c) {
          const offset = stance(
            a.mealPortion ?? w.land[a.p].stock,
            yaw,
            reachTray,
            peckReach(a.species, size, young),
          );
          current.x += weight * offset.dx;
          current.z += weight * offset.dz;
          yaw += weight * offset.turn;
          if (t < 9 || t > 27) footwork = weight;
        }
      }
      const climb = animal && a.climb ? climbPose(a.climb, fraction, size) : undefined;
      if (climb) {
        current.y += climb.y;
        current.x += climb.x;
        current.z += climb.z;
        if(animal&&a.climb?.cross)yaw=Math.PI+crossingTurn(a.climb,fraction);
        incline = 0;
      }
      const single = animal && a.id === follow && !companion;
      const aspect = single ? engine!.getAspectRatio(cam) : 1;
      const shortAxis = Math.min(1, aspect);
      if (single && shot && shot.id === a.id) {
        // Compute the normal whole-body fit afresh before composing the
        // shot. Never feed the previous close-up radius back into the fit.
        cam.fov = normalFov;
        cam.beta =
          (aquatic ? 0.84 : horse ? 1.27 : bird ? 1.22 : 1.13) -
          0.34 * (1 - shot.approach);
        if (guidedYaw === undefined) {
          guidedYaw = flank(yaw, current.x, current.z);
          side = Math.sign(angleDelta(Math.PI - yaw, guidedYaw)) || 1;
        }
        if (!shot.reduced)
          guidedYaw = guideAngle(
            guidedYaw,
            Math.PI - yaw + side * 1.27,
            engine!.getDeltaTime(),
          );
        cam.alpha = guidedYaw + shot.azimuth;
        autoRadius = cam.radius;
      }
      let fitted = 0;
      if (single && autoRadius !== undefined) {
        if (Math.abs(cam.radius - autoRadius) > 0.001) autoRadius = undefined;
        else {
          fitted = trackingRadius(
            a.species,
            fox || longNeck ? (age?.scale ?? 1) : size,
            aspect,
            cam.fov,
            cam.beta,
          );
          if (fox) {
            // Account for the snow leopard’s longer tail. Body fit uses metres,
            // while the UI's standard orbit assumes a large land animal.
            fitted = Math.max(
              fitted * foxSize(a.species),
              ((a.species === "雪豹" ? 4 : 3.65) * size * 0.6 * Math.max(1 / aspect, Math.cos(cam.beta))) /
                Math.sin(cam.fov / 2),
            );
          }
          // Portrait genealogy shares the frame with the tool rail. Leave
          // room for the foal's muzzle and for head movement near the edges.
          if (portraitPanel && aspect < 1)
            fitted /= 1 - Math.min(0.32, rightRail);
          if (sidePanel) fitted *= 1 + Math.min(0.45, sidePanel) * 0.71;
          if (!bird) autoRadius = cam.radius = fitted;
        }
      }
      const dist =
        a.id === follow ? cam.radius : V.Distance(current, cam.position);
      // Portrait pairs occupy a large fraction of the short axis even
      // when the fitted camera has to move farther from the subjects.
      const trackedPair =
        companion &&
        (a.id === follow || a.id === companion || school.includes(a.id));
      // A two-metre ichthyosaur occupies the same screen width farther
      // from the lens than the original 789 mm reference swimmer.
      const detailFactor =
        // Keep a tracked long-bodied grazer at the same projected detail as a 2.84 m grazer.
        animal && a.id === follow && (longNeck || elephant || isStegosaur(a.species) || isAnkylosaur(a.species) || isHadrosaur(a.species))
          ? 2.84 / catalog[a.species].length
          :
        animal && isAirBreather(a.species)
          ? (2.8 * 0.789) / catalog[a.species].length
          : aquatic
            ? 2.8
            : 1;
      const detailDistance =
        (single && autoRadius !== undefined
          ? Math.min(4.4, dist * shortAxis * detailFactor)
          : dist * detailFactor) *
        (trackedPair ? Math.min(0.88, engine!.getAspectRatio(cam) * 0.88) : 1);
      const wanted =
        (single && (close || shot?.id === a.id)) ||
        (animal && scope?.id === a.id)
          ? ""
          : animal
            ? level(detailDistance, previous?.lod, true)
            : pedestrianLevel(
                detailDistance,
                previous?.lod,
                cam.radius < 22 ? Infinity : engine!.getRenderHeight() / (2 * Math.tan(cam.fov / 2)),
              );
      let lod = wanted;
      if (animal) {
        const asset = catalog[a.species].asset;
        if (detailDistance < 14 && wanted !== "" && previous?.lod !== "") {
          pinned.add(asset + "-mid");
          pool.request(asset + "-mid");
        }
        if (detailDistance < 4.85 || wanted === "") {
          pinned.add(asset);
          pool.request(asset);
        }
        if (!libraries.has(asset + wanted)) {
          if (pool.failed(asset + wanted)) degraded.add(a.species);
          if (libraries.has(asset + "-mid")) lod = "-mid";
          else if (libraries.has(asset + "-far")) lod = "-far";
          else if (libraries.has(asset)) lod = "";
          else {
            absent.add(a.species);
            if (pool.failed(asset + "-far")) degraded.add(a.species);
            if (single) cam.target.copyFrom(current);
            continue;
          }
        }
        if (lod !== "-far") pinned.add(asset + lod);
        pendingMotion.delete(a.id);
      }
      if (!previous || lod !== previous.lod) {
        const next = actor(animal ? catalog[a.species].asset : "", a.id, lod);
        next.steer = steer;
        if (resume) next.phase = resume.phase;
        if (previous) {
          next.supports = previous.supports;
          next.gaze = previous.gaze;
          next.blend = previous.blend;
          if (previous.instance && next.instance)
            transferPose(previous.instance.skeletons[0], next.instance.skeletons[0]);
          next.root.rotation.copyFrom(previous.root.rotation);
          next.root.position.copyFrom(previous.root.position);
          next.phase = previous.phase;
          next.positioned = true;
          previous.instance?.dispose();
          previous.root.dispose();
        }
        actors.set(a.id, next);
      }
      const visual = actors.get(a.id)!;
      const { root, instance } = visual;
      const last = root.position;
      root.position = current;
      const dx = root.position.x - last.x,
        dz = root.position.z - last.z;
      const distance = visual.positioned ? Math.hypot(dx, dz) : 0;
      if (animal) {
        const now = w.time + fraction;
        const body=visual.outlineMesh;
        if(body){
          // A narrow selection rim follows the actual skinned mesh, not a
          // second proxy. Fade it out as the real body fills the frame.
          const metresPerPixel=2*dist*Math.tan(cam.fov/2)/innerHeight;
          const span=catalog[a.species].length;
          const pixels=span*size/metresPerPixel;
          const selected=bird
            ? highlightFlight && (single || !!trackedPair) && !close && !shot
            : highlightFish && school.includes(a.id) && pixels<64;
          if(selected){
            body.outlineColor=rimColor;
            body.outlineWidth=bird
              ? Math.min(span * .017, metresPerPixel * 1.45 / size)
              : Math.min(span*.077,metresPerPixel*1.25/size)*Math.min(1,(64-pixels)/24);
          }
          if(!!body.renderOutline!==selected)body.renderOutline=selected;
        }
        if (!visual.coat) {
          const mesh = root.getChildMeshes().find((m) => m.skeleton) as Mesh;
          visual.coat = coat(mesh, a.species, pattern(w, a));
          if (young) visual.develop = development(mesh, a.species);
        }
        const display = colors.get(a.id) ?? 0;
        const cycle = w.climate ? moult(a, w.time + fraction) : undefined;
        visual.coat(age?.remaining ?? 0, display, w.time>=seniorAt(a), cycle?.band);
        visual.develop?.(young);
        if (
          age ||
          fox ||
          longNeck || elephant || isCervid(a.species) || isBovid(a.species) ||
          isPermian(a.species) || crocodilian(a.species) ||
          a.species === "北極茴魚"
        ) {
          root.scaling.setAll(size);
          visual.fit ??= proportions(instance!.skeletons[0], a.species);
        }
        const remaining = a.timer - fraction;
        const rest = basking && !stepping
          ? .48 * ease((playTime - remaining) / 9) * ease(remaining / 9)
          : a.action === "休息" && !stepping
            ? ease((restTicks - remaining) / 12) * ease(remaining / 12)
            : 0;
        const breath = Math.sin(((restTicks - remaining) * Math.PI) / 14);
        const pool = w.land[a.p].type === "池塘";
        const drop =
          horse || fox || shell
            ? 0
            : rest *
              size *
              (aquatic
                ? 0.39
                : pool
                  ? 0.025
                  : (crocodilian(a.species) ? 0.034 : 0.054) - 0.006 * breath);
        const peer = a.contact && partners.get(a.contact.peer);
        let greeting: ReturnType<typeof familyGaze> | undefined;
        let glance = 0,
          carePitch = 0;
        if (peer && a.contact) {
          const other = V.Lerp(
            position(peer.p),
            position(peer.path[0] ?? peer.p),
            peer.t,
          );
          const toward = other.subtract(current);
          const aim = Math.atan2(-toward.z, toward.x) + Math.PI;
          const delta = angleDelta(yaw, aim);
          // A lateral glance avoids turning the whole animal through its
          // partner. A short head lift is visible on a head-on approach.
          const age = now - a.contact.since;
          const attention = ease(age / 5);
          glance =
            attention *
            ease((Math.PI - Math.abs(delta)) / 0.65) *
            Math.max(-0.52, Math.min(0.52, delta)) *
            (aquatic ? 0.33 : 1);
          // Parent looks down to the smaller animal, which lifts its head in
          // response. Blend out with growth and avoid bowing to a peer behind.
          const guarding = caregiver(peer, a, w.time);
          const following = caregiver(a, peer, w.time);
          if (guarding || following) {
            const weight = growth(guarding ? peer : a, w.time).young;
            carePitch =
              attention *
              ease((Math.PI - Math.abs(delta)) / 1.4) *
              weight *
              (guarding ? -0.26 : 0.19) *
              (0.82 + 0.18 * Math.sin(age * 0.32 + (guarding ? 1 : 0)));
            if (
              bird &&
              !a.t &&
              !peer.t &&
              !a.path.length &&
              !peer.path.length
            ) {
              greeting = familyGaze(delta, age, guarding, weight);
              glance = carePitch = 0;
            }
            if(nursingPose){
              carePitch=nursingPose.pitch;
              glance=nursingPose.glance;
            }
            pitch += carePitch;
          } else {
            greeting = peerGaze(a, peer, delta, age);
            glance = 0;
          }
        }
        // Look at the moving opponent, while retaining the path heading for planted paws.
        const stalk = rival && alertPair && a.action==="伏低觀察" && isFelid(a.species)
          ? ease((now-alertPair.since)/6)*ease((alertPair.since+24-now)/6) : 0;
        if (rival && !peer) {
          const at=V.Lerp(position(rival.p),position(rival.path[0]??rival.p),rival.t);
          const delta=angleDelta(yaw,Math.atan2(current.z-at.z,at.x-current.x)+Math.PI);
          glance= Math.max(-.46,Math.min(.46,delta))*ease((Math.PI-Math.abs(delta))/.75);
          pitch+=.12*stalk;
        }
        if (a.action === "林緣避雨" || a.action === "雨中潛伏") {
          let since = now;
          if (a.journal)
            for (let i = a.journal.length - 1; i >= 0; i--) {
              if (a.journal[i].kind === a.action) {
                since = a.journal[i].at;
                break;
              }
            }
          const cover =
            ease((now - since) / 9) * ease(((w.rainUntil ?? now) - now) / 9);
          if (bird) carePitch -= cover * (0.22 + 0.04 * Math.cos(now * 0.12));
          else if (pool)
            root.position.y -=
              cover * size * (0.044 + 0.007 * Math.sin(now * 0.15));
          else pitch -= cover * (horse ? 0.21 : 0.134);
        }
        if (rest && !aquatic && !longNeck)
          pitch +=
            rest *
            (pool ? 0.036 : w.land[a.p].type === "食臺" ? -0.093 : -0.196);
        root.rotation.y = yaw;
        if (!aquatic && !bird) root.rotation.z = incline;
        let airContact: V | undefined;
        let rise = 0;
        if (aquatic) {
          const bottom = isBenthos(a.species) ? benthic[a.species] : undefined;
          const marine = isAirBreather(a.species)
            ? pelagic[a.species]
            : undefined;
          const wave = (w.time + fraction) * 0.072 + a.id * 1.9;
          const eating = a.mealSource !== undefined;
          const reach = eating
            ? ease(
                Math.min(
                  1,
                  Math.max(0, (35 - a.timer + fraction) / 10),
                  Math.max(0, (a.timer - fraction) / 10),
                ),
              )
            : 0;
          const portion = visual.ration!;
          portion.setEnabled(eating && a.timer > 6);
          if (eating) {
            const toward = position(a.mealSource!).subtract(origin).normalize();

            root.position.addInPlace(
              toward.scale(
                (marine
                  ? 1.27 - 0.435 * size * catalog[a.species].length
                  : 0.97 + 0.24 * (1 - size)) * reach,
              ),
            );
            portion.position.copyFrom(origin.add(toward.scale(1.21)));
            portion.position.y += 0.056;
            portion.rotation.y = yaw;
            portion.scaling.setAll((size * catalog[a.species].length) / 0.789);
            portion.updateVerticesData(
              "position",
              visual.pellets!.update(35 - a.timer + fraction,!!bottom),
              true,
            );
          }
          root.position.y -=
            0.39 +
            (((bottom ?? marine)?.depth ?? 0.39) - 0.39) * (1 - reach) +
            0.054 * Math.sin(wave) * (1 - reach) * (1 - (podPose?.weight ?? 0)) + (podPose?.depth ?? 0) -
            (0.286 + 0.07 * (1 - size)) * reach;
          if (marine && a.action === "浮升換氣") {
            const rise =
              ease((surfaceTicks - remaining) / 10) * ease(remaining / 10);
            const surface = sheets.get(a.p)?.(0, 0) ?? position(a.p).y;
            const nose =
              size *
              catalog[a.species].length *
              ((isCetacean(a.species) ? .087 : .017) + (0.45 - marine.naris) * 0.067);
            root.position.y +=
              (surface + 0.013 - nose - root.position.y) * rise;
            root.rotation.z = -0.067 * rise;
            // A single expanding ring at the same nostril used for surfacing.
            // Keep the waterline test separate from underwater feeding pulses.
            if (dist < 16 && remaining <= surfaceTicks - 8 && remaining >= 8) {
              const forward = (0.45 - marine.naris) * size * catalog[a.species].length;
              airContact = new V(root.position.x - forward * Math.cos(yaw),
                root.position.y + nose, root.position.z + forward * Math.sin(yaw));
            }
          }
          visual.blob.position.y =
            position(a.p).y - 1.29 - root.position.y + drop;
          root.rotation.x = 0.026 * Math.sin(wave * 1.4) + (podPose?.roll ?? 0);
          rise = reach;
          if (!marine || a.action !== "浮升換氣")
            root.rotation.z =
              (marine ? -0.114 : bottom ? -0.19 : -0.405) * reach + (podPose?.tilt ?? 0);
          visual.blob.rotation.set(-root.rotation.x, 0, -root.rotation.z);
        }
        const waterAt = (p: number) => (w.land[p].type === "池塘" ? 0.26 : 0);
        let wetT = progress;
        if (!aquatic) {
          const start = !!waterAt(a.p),
            end = !!waterAt(to);
          if (start !== end) {
            const at = position(end ? to : a.p);
            wetT = wetProgress(
              start,
              end,
              Math.hypot(root.position.x - at.x, root.position.z - at.z),
            );
          }
          root.position.y -= size * waterDepth(start, end, wetT) * (shell ? (.177*shell)/.26 : 1);
          if(shell) {
            const board=(tile:number)=>w.land[tile].type==="食臺"?1:0;
            root.position.y+=.096*(board(a.p)*ease(1-progress*4)+board(to)*ease((progress-.75)*4));
          }
        }
        if (w.enrichment) {
          const slab = (p: number) => w.enrichment?.[p]?.kind === "曬背石灘" ? .054 : 0;
          root.position.y += slab(a.p)*ease(1-progress*2) + slab(to)*ease(2*progress-1);
        }
        root.position.y -= drop;
        if (!aquatic) visual.blob.position.y = 0.018 + drop;
        // The sixth window is reserved for climbing or galloping by family.
        if (isPrimate(a.species)) visual.blob.setEnabled(!climb || climb.y < .06 || a.action==="高臺觀望" || !!a.climb?.cross);
        const clip = instance!.animationGroups[0];
        const swimming = waterAt(wetT > 0.5 ? to : a.p) > 0;
        // A pursuit may spend one tick at a cell centre before repathing.
        // Hold the running pose there instead of crossfading to idle.
        const cat=isFelid(a.species) ? felineModels[a.species] : undefined;
        const running=cat && a.action==="追逐" && !waiting;
        const action =
          (a.path.length && !waiting) || stepping || climb?.walking
            ? swimming
              ? 1
              : 0
            : playing || a.action === "進食"
              ? 3
              : a.action === "飲水"
                ? 4
                : 2;
        const cycles = [6, 2.2, 0.55, 1.4, 1];
        const propel = running || action === 0 || (aquatic && action === 1);
        if (propel)
          visual.phase =
            visual.phase + (backing || nursingPose?.reverse ? -1 : 1) *
            (distance + Math.abs(turn) * (aquatic ? 0.15 : 0.78)) /
              ((running ? cat.gallop : catalog[a.species].stride) * (longNeck ? age?.scale ?? 1 : size));
        const phase =
          aquatic && action===3 && a.mealSource!==undefined && isBenthos(a.species) ? ventralPhase(35-a.timer+fraction) : !aquatic && action === 3
            ? Math.min(1, (35 - a.timer + fraction) / 35)
            : !aquatic && action === 4
              ? Math.max(
                  0,
                  Math.min(
                    1,
                    (30 - a.timer + fraction - (synapsid(a.species) ? 8 : 0)) /
                      (synapsid(a.species) ? 14 : 30),
                  ),
                )
              : propel
                ? (visual.phase % 1 + 1) % 1
                : (((w.time + fraction) * cycles[action]) / 20 + a.id * 0.37) %
                  1;
        const sample =
          rest > 0 && !basking
            ? aquatic
              ? ((restTicks - remaining) / 49) % 1
              : 0.5
            : phase;
        // Feeding, drinking, sleeping, encounters and flight own their
        // contact points. Keep treatment reactions out of those clips.
        const reaction =
          !peer &&
          !rest &&
          !stepping &&
          action !== 3 &&
          action !== 4 &&
          a.action !== "休息" &&
          !(bird && action === 0) &&
          !a.passage
            ? recovery(a, now)
            : undefined;
        const noise =
          !reaction && !stepping && alertable(a) && disturbance(a, now);
        let alert: ReturnType<typeof vigilance> | undefined;
        if (noise) {
          const site = position(noise.value);
          const bearing =
            Math.atan2(root.position.z - site.z, site.x - root.position.x) +
            Math.PI -
            yaw;
          alert = vigilance(a.species, a.id, now - noise.at, young, bearing);
        }
        const watcher = watchers.get(a.id);
        const look = visual.gaze!(
          now,
          greeting ??
            (!reaction && !alert
              ? watcher && notice(w, a, watcher, root.position, yaw, fraction, age?.scale ?? 1)
              : undefined),
          !!greeting ||
            (!a.contact &&
              (a.action === "巡遊" ||
                a.action === "適應" ||
                a.action === "社交")),
        );
        if (look && !bird) {
          pitch += look.pitch;
          glance += look.turn;
        }
        let rippleTip: V | undefined;
        if (bird) {
          const fly = !!arc;
          const u = arc?.phase ?? 0;
          const frame =
            footwork !== undefined
              ? 30 + 10 * footwork
              : fly
                ? flightFrame(u).frame
                : action === 0
                  ? 30 + 10 * phase
                  : action === 3 || action === 4
                    ? 148 +
                      24 *
                        (action === 3
                          ? Math.max(0, Math.min(1, (phase * 35 - 9) / 17))
                          : phase)
                    : 28 * ((now / 12 + a.id * 0.3) % 1);
          const flightLift = arc?.lift ?? 0;
          const open = ease(u / 0.21) * ease((1 - u) / 0.21);
          if (trackedPair && fly) pairSpread = Math.max(pairSpread, open);
          // The wings can extend well above the body. Pull back throughout
          // the approach to full spread, unless the player has taken control.
          if (single && autoRadius !== undefined) {
            const profile = catalog[a.species];
            if ("span" in profile) {
              let spread = flightRadius(
                profile.span * size,
                aspect,
                cam.fov,
                cam.alpha + yaw,
                cam.beta,
              );
              if (isPterosaur(a.species) && !sidePanel && !portraitPanel && !shot) {
                const fit = membraneFit(fitted, spread, profile.span * size,
                  aspect, cam.fov, cam.beta, cam.lowerRadiusLimit ?? 0);
                fitted = fit.body;
                spread = fit.spread;
              }
              autoRadius = cam.radius =
                fitted + (fly ? open : 0) * Math.max(0, spread - fitted);
            }
          }
          const tray =
            w.land[a.p].type === "食臺" && w.land[to].type === "食臺"
              ? 0.1
              : w.land[a.p].type === "食臺"
                ? trayRise(
                    Math.hypot(current.x - origin.x, current.z - origin.z),
                  )
                : w.land[to].type === "食臺"
                  ? trayRise(
                      Math.hypot(
                        current.x - destination.x,
                        current.z - destination.z,
                      ),
                    )
                  : 0;
          const peak =
            a.passage?.crest === undefined
              ? Math.max(origin.y, destination.y)
              : a.passage.crest * step;
          const lift = crossing!==undefined ? flightLift*3.85 : altitude(
            flightLift,
            a.passage?.length ?? 1,
            current.y,
            peak,
          );
          root.position.y += tray + drop + lift;
          visual.blob.position.y = ground
            ? ground(current.x, current.z) + 0.018 - root.position.y
            : 0.018 - lift;
          visual.blob.visibility = 1 - 0.68 * flightLift;
          // Take-off and landing already key both the skeleton and Mantle.
          // Crossfading just the bones leaves a folded mesh on spread wings
          // when a slow frame skips the last part of the landing.
          const flightClip = 6;
          if ((visual.blend.action === flightClip) !== fly)
            visual.blend.action = -1;
          // The tray turn and peck are a single gesture. A second hip blend
          // between them sinks the planted toes into the boards.
          visual.playback!(
            visual.blend,
            now,
            fly ? flightClip : action,
            0,
            () => {
              for (const group of instance!.animationGroups)
                group.goToFrame(
                  group.from + ((group.to - group.from) * frame) / 172,
                );
              const beat = fly && practiceStroke(u, crossing !== undefined ? 2 : a.passage?.length ?? 1, young);
              if (beat) {
                visual.stroke ??= wingStroke(instance!.skeletons[0], instance!.animationGroups);
                visual.stroke(beat, frame);
              }
              visual.fit?.(young);
              if (look) {
                const rig = instance!.skeletons[0];
                aimHead(
                  rig,
                  yaw,
                  look.pitch * 0.4,
                  look.turn * 0.38,
                  "spine_3",
                );
                aimHead(rig, yaw, look.pitch * 0.6, look.turn * 0.62);
              }
              if (glance || carePitch)
                aimHead(instance!.skeletons[0], yaw, carePitch, glance);
              if (alert)
                alertPose(instance!.skeletons[0], a.species, yaw, alert);
              if (reaction)
                recoverPose(instance!.skeletons[0], a, yaw, reaction);
              settleBird(instance!.skeletons[0], yaw, a.id, rest, breath);
              if (action === 3)
                aimHead(
                  instance!.skeletons[0],
                  yaw,
                  -0.22 *
                    ease((phase - 0.25) / 0.15) *
                    ease((0.84 - phase) / 0.16),
                  0,
                  "mouth_lower",
                );
            },
          );
          if (action === 4 && drinkBank !== undefined) {
            const shore = waterMargins.get(drinkBank);
            if (shore) {
              visual.sip ??= sipRig(instance!.skeletons[0], a.species);
              const base = position(a.p);
              const dir = position(drinkBank).subtract(base).normalize();
              // Sample the rendered quarter-metre grid, including its sloped rim.
              const level = (d: number) =>
                shore(dir.x * (d - 1.5), dir.z * (d - 1.5)).water;
              const y0 = level(0),
                y1 = level(0.25),
                y2 = level(0.5);
              rippleTip = visual.sip(phase, yaw, base, (d) =>
                d < 0.25
                  ? y0 + Math.max(0, d * 4) * (y1 - y0)
                  : y1 + Math.min(1, d * 4 - 1) * (y2 - y1),
              );
            }
          }
          if (action === 3 && !visual.peck) {
            const food = mouthful(scene, root, rationMaterial, !!cache);
            food.parent = null;
            food.metadata = { recipient: a.id };
            root.onDisposeObservable.add(() => food.dispose());
            visual.peck = peckRig(instance!.skeletons[0], a.species, food);
          }
          visual.peck?.(
            action === 3 ? phase : -1,
            a.mealPortion ?? w.land[a.p].stock,
            position(a.p),
            yaw,
            size,
          );
        } else {
          if(jumped && (climb || visual.blend.action === 5)) {
            visual.blend.action=-1;
            visual.supports.clear();
          }
          visual.playback!(
            visual.blend,
            now,
            climb?.climbing || running ? 5 : action + (peer ? 10 : 0),
            bend,
            () => {
              const key = climb?.climbing ? climb.frame : (running ? 5 : action) * 50 + 48 * sample;
              clip.goToFrame(reelFrame(visual.reel!, clip.to, key));
              visual.fit?.(
                young,
                a.species === "北極茴魚" && display === 2
                  ? 0.13 + 0.045 * Math.sin(now * 0.23)
                  : 0,
                sex(a) === "雄",
                cycle?.antler,
              );
              if (isElephant(a.species)) {
                if(action===4 && phase>.5){
                  visual.transfer ??= bindTransfer(instance!.skeletons[0],clip);
                  visual.transfer(phase);
                }
                const heat=heatAt(w);
                if(heat){
                  visual.ears ??= bindEars(instance!.skeletons[0],clip);
                  visual.ears(fanRate(a,a.species,heat,now));
                }
              }
              if(stalk) aimHead(instance!.skeletons[0],yaw,-.21*stalk,0,"spine_4");
              if (terrace && visual.bite)
                terraceNeck(
                  instance!.skeletons[0],
                  yaw,
                  visual.bite.tip(),
                  terrace,
                );
              else if (meal && !cat)
                aimHead(instance!.skeletons[0], yaw, meal.pitch, meal.turn);
              else if ((rest || pitch || glance) && isSauropod(a.species) && action !== 3 && action !== 4) {
                visual.cervical ??= bindCervical(instance!.skeletons[0], a.species);
                visual.cervical(pitch, glance, rest, breath);
              }
              else if (pitch || glance)
                aimHead(instance!.skeletons[0], yaw, pitch, glance);
              if (alert)
                alertPose(instance!.skeletons[0], a.species, yaw, alert);
              if (reaction)
                recoverPose(instance!.skeletons[0], a, yaw, reaction);
            },
          );
          // The approaching snout can cross the camera ray before the first
          // feeding tick. Bind it for the tracked swimmer even without pellets.
          if (rise > 0 || (aquatic && a.id === (scope?.id || follow))) {
            const profile = catalog[a.species];
            visual.lip ??= isBenthos(a.species)?ventralBite(instance!.skeletons[0],a.species):surfaceBite(
              instance!.skeletons[0], profile.length,
              isAirBreather(a.species) ? 0.0013 : "hook" in profile ? 0.008 + profile.hook : -0.03,
              isAirBreather(a.species) ? 0.435 * 0.789 : undefined,
            );
          }
          if (rise > 0) {
            const bottom = isBenthos(a.species)
              ? benthic[a.species]
              : undefined;
            const mouth = visual.lip!();
            const feed = visual.ration!.position;
            // The 25 cm shoreline grid drops toward the feeder. Keep
            // the pellets on that surface as the snout advances.
            feed.x += (mouth.x - feed.x) * rise;
            feed.z += (mouth.z - feed.z) * rise;
            const level = sheets.get(a.p)?.(
              feed.x - origin.x,
              feed.z - origin.z,
            );
            // Sink the ration for the ventral mouth and keep the snout submerged.
            if (level !== undefined) {
              const sink = ease((35 - a.timer + fraction) / 8);
              feed.y = level + (bottom ? .056 - sink * (bottom.forward ? .254 : .171) : .004);
            }
            const correction = (feed.y - mouth.y) * rise;
            root.position.y += correction;
            visual.blob.position.y -= correction;
            if (rise > 0.91) {
              mouth.y += correction;
              if (!bottom) rippleTip = mouth;
            }
          }
          if (meal && action === 3) {
            const board = position(a.p);
            visual.alignBite?.(root,board,a.mealPortion ?? w.land[a.p].stock,yaw+meal.turn,phase*35);
            visual.feline?.(root,board,a.mealPortion ?? w.land[a.p].stock,yaw,phase*35);
            visual.plant ??= contactRig(instance!.skeletons[0]);
            visual.plant!(
              visual.supports,
              visual.phase,
              root.position.y,
              false,
              false,
              size,
              { ...meal, board },
              visual.feline ? traySupport(board,size) : undefined,
            );
          } else if (!running && action === 2 && !pool && !aquatic && !climb) {
            visual.plant ??= contactRig(instance!.skeletons[0]);
            visual.plant!(
              visual.supports,
              visual.phase,
              root.position.y + drop,
              false,
              true,
              size,
            );
          } else if (
            !climb && (running || action === 0 ||
              (!climb && visual.blend.source.size && !waterAt(a.p) && !waterAt(to))) &&
            visual.plant &&
            (slope || w.land[a.p].h === w.land[to].h)
          )
            visual.plant(
              visual.supports,
              visual.phase,
              root.position.y,
              !!visual.blend.source.size,
              false,
              size,
              undefined,
              ground,
            );
          else visual.supports.clear();
          if (visual.bite)
            visual.bite.serve(
              action === 3 && a.action === "進食" ? phase : -1,
              a.mealPortion ?? w.land[a.p].stock,
              position(a.p),
              yaw,
            );
          const movingInWater = action === 1 && !aquatic && dist < 19;
          if (movingInWater) {
            const { mesh, positions, colors } = (visual.bow ??= bow(root));
            const show = bowWave(
              w.land,
              waterMargins,
              root.position.x,
              root.position.y,
              root.position.z,
              yaw,
              shell ? size*shell/3 : size,
              now,
              positions,
              colors,
            );
            mesh.setEnabled(show);
            if (show) {
              mesh.updateVerticesData("position", positions, true);
              mesh.updateVerticesData("color", colors);
            }
          } else visual.bow?.mesh.setEnabled(false);
          if (action === 4) {
            if (horse && !primate && !longNeck && !elephant) {
              const head = instance!.skeletons[0].bones.find(
                (b) => b.name === "head",
              )!;
              const bind = V.TransformCoordinates(
                new V(1.43, 1.277, 0),
                head.getAbsoluteInverseBindMatrix(),
              );
              rippleTip = V.TransformCoordinates(
                bind,
                head.getTransformNode()!.computeWorldMatrix(true),
              );
            } else rippleTip = visual.bite?.tip();
          }
        }
        if (airContact) rippleTip = airContact;
        visual.wake?.mesh.setEnabled(false);
        if (rippleTip && remaining > 0 && dist < 16) {
          const tip = rippleTip;
          const col = Math.round((tip.x - axis(0)) / 3),
            row = Math.round((tip.z - axis(0)) / 3);
          const tile = tileAt(col,row);
          const sheet = col >= 0 && col < sideOf(world()) ? sheets.get(tile) : undefined;
          if (sheet) {
            const u = tip.x - axis(col),
              v = tip.z - axis(row),
              y = sheet(u, v);
            const margin = waterMargins.get(tile)!(u, v).margin;
            const pulse = contactPulse(
              airContact ? Math.abs(tip.y - (y ?? -Infinity)) - 0.018 : tip.y - (y ?? -Infinity),
              margin,
              airContact ? (surfaceTicks - 8 - remaining) / (surfaceTicks - 16) : aquatic ? (35 - remaining) / 8 : phase * 2.5,
              size * (airContact ? 0.86 : bird ? 0.36 : aquatic ? 0.45 : horse ? 0.66 : 1),
            );
            if (pulse && y !== undefined) {
              const { mesh, pts } = (visual.wake ??= makeRipple(root));
              mesh.setEnabled(true);
              mesh.position.set(tip.x, y + 0.005, tip.z);
              mesh.scaling.set(pulse.diameter, 1, pulse.diameter);
              mesh.visibility = pulse.opacity * ease(remaining / 3);
              for (let i = 0; i < pts.length; i += 3) {
                const px = u + pts[i] * pulse.diameter,
                  pz = v + pts[i + 2] * pulse.diameter;
                let height = sheet(px, pz);
                if (height === undefined) {
                  const dx = Math.round(px / 3),
                    dz = Math.round(pz / 3);
                  if (
                    col + dx >= 0 &&
                    col + dx < sideOf(world()) &&
                    w.land[moveBy(tile,dx,dz)]?.h === w.land[tile].h
                  )
                    height = sheets.get(moveBy(tile,dx,dz))?.(
                      px - 3 * dx,
                      pz - 3 * dz,
                    );
                }
                pts[i + 1] = height === undefined ? -0.07 : height - y;
              }
              mesh.updateVerticesData("position", pts, true);
            }
          }
        }
        if (grassMotion && !aquatic && dist < 10) {
          for (const foot of visual.feet) {
            const m = foot.computeWorldMatrix(true).m;
            grassMotion.touch(m[12], m[13], m[14], (shell ? shell*.15 : bird ? 0.24 : 0.3) * size);
          }
          if (!bird && !swimming) {
            const p = root.position;
            for (const offset of shell ? [0] : [-0.52, 0, 0.52]) {
              grassMotion.touch(
                p.x + Math.cos(yaw) * offset * size,
                p.y + 0.075 * size,
                p.z - Math.sin(yaw) * offset * size,
                (shell ? shell*.34 : 0.49) * size,
              );
            }
          }
        }
        if (!aquatic && lod === "") {
          const amount = Math.max(
            closure(a.species, a.id, now, rest),
            reaction?.blink ?? 0,
            alert?.blink ?? 0,
          );
          if (amount > 0.001)
            visual.lids ??= eyelids(
              instance!.skeletons[0],
              a.species,
              lidMaterial,
              cache ? 1 : 0,
            );
          visual.lids?.(amount);
        }
        if (scope?.id === a.id && scope.automatic) {
          if (visual.chest)
            visual.chest
              .computeWorldMatrix(true)
              .getTranslationToRef(scope.mark);
          else {
            scope.mark.copyFrom(root.position);
            scope.mark.y +=
              (aquatic
                ? 0
                : bird
                  ? 0.29
                  : primate ? .229 : longNeck ? 2.089 : elephant ? 1.779 : fox || horse
                    ? 0.97
                    : synapsid(a.species)
                      ? 0.72
                      : runner ? .261*runner : crown ? .225*crown : shell ? .16*shell : 0.36) * size;
          }
        }
        if (age || fox || longNeck || elephant || isCervid(a.species) || isBovid(a.species) || isPermian(a.species) || crocodilian(a.species))
          visual.blob.position.y /= size;
        // At medium and far LODs the bird casts a single quad. Its parent
        // only yaws, so local Y can be solved without an inverse matrix.
        if (bird && lod !== "" && (ground || visual.draped)) {
          const mesh = visual.bodyShadow!,
            m = mesh.computeWorldMatrix(true).m;
          const points = mesh.getVerticesData("position")!;
          for (let i = 0; i < points.length; i += 3) {
            const x = points[i],
              z = points[i + 2];
            points[i + 1] = ground
              ? (ground(
                  m[0] * x + m[8] * z + m[12],
                  m[2] * x + m[10] * z + m[14],
                ) +
                  0.018 -
                  m[13]) /
                m[5]
              : 0;
          }
          mesh.updateVerticesData("position", points, true);
          visual.draped = !!ground;
        }
        if (lod === "") {
          const model = catalog[a.species];
          visual.shadePose ??= groundShadow(
            visual.bodyShadow!,
            instance!.skeletons[0],
            model.length,
            model.domain,
          );
          const floor = aquatic
            ? position(a.p).y - 1.29
            : root.position.y + visual.blob.position.y * size;
          visual.shadePose(
            floor,
            size,
            sun.direction,
            !scene.shadowsEnabled && !raining,
            ground,
          );
        }
        if(single&&underside&&isBenthos(a.species)){
          visual.lip??=ventralBite(instance!.skeletons[0],a.species);
          cam.target.copyFrom(visual.lip());
          cam.fov=portraitFov(aspect);
        }else if (single && close) {
          if (cheek)
            cam.alpha = cheek(
              cam.alpha,
              yaw,
              now,
              !a.path.length && (a.action === "飲水" || a.action === "進食"),
            );
          visual.anchor ??= headAnchor(instance!.skeletons[0], a.species);
          visual.anchor(cam.target);
          cam.fov = portraitFov(engine!.getAspectRatio(cam));
        } else if (single && visual.chest && visual.blend.action === 6) {
          // Flight clips also animate the hips above the travelling root.
          // Follow the thorax during a flight even after a manual zoom.
          visual.chest.computeWorldMatrix(true).getTranslationToRef(cam.target);
        } else if (a.id === follow && !companion)
          cam.target.copyFrom(
            root.position.add(
              new V(
                0,
                (aquatic
                  ? 0
                  : bird
                    ? 0.29
                    : primate ? .229 : longNeck ? 2.089 : elephant ? 1.779 : fox || horse
                      ? (isBovid(a.species) ? 1.35 : 0.97)
                      : synapsid(a.species)
                        ? 0.79
                        : runner ? .261*runner : crown ? .225*crown : shell ? .16*shell : 0.38) *
                  size +
                  drop,
                0,
              ),
            ),
          );
        if (single && shot && shot.id === a.id) {
          const face = portrait(a.species);
          // Leave airborne birds room for the entire stroke. Suppress
          // close-ups on fallback LODs while the near rig is streaming.
          const weight =
            lod === ""
              ? shot.portrait * (bird ? 1 - ease((arc?.lift ?? 0) / 0.34) : 1)
              : 0;
          if (weight) {
            visual.anchor ??= headAnchor(instance!.skeletons[0], a.species);
            visual.anchor(guidedEye);
            V.LerpToRef(cam.target, guidedEye, weight, cam.target);
          }
          const distance = face.distance * (fox ? size : Math.sqrt(size));
          cam.lowerRadiusLimit = 0.64 * distance;
          cam.radius =
            cam.radius * (1 - weight) * (1 + 1.35 * (1 - shot.approach)) +
            weight * distance;
          cam.beta += (face.beta - cam.beta) * weight;
          cam.fov += (portraitFov(aspect) - cam.fov) * weight;
        }
      } else if ("job" in a) {
        const handcart=a.id===-19 || (a.id===-1 && !!(w.keeper?.cart?.local||w.keeper?.cart?.trips));
        const visit = a.id === -4 ? w.vet?.clinic : undefined;
        const stationWork = visit?.trip?.work ?? 0;
        const vehicle=a.id===-17?equipment(w.institute!.escort!):undefined;
        const unload = vehicle ? (vehicle==="提箱"?.55:.12)*Math.sin(Math.PI*Math.min(1,a.work/handover[vehicle])) : a.id===-16 ? (a.work ? .55+.22*Math.sin((a.work+fraction)*.38) : 0) : stationWork ? Math.sin(Math.PI * (stationWork + fraction) / 30) : Math.sin(
          (Math.PI * a.work) / (a.id === -8 ? sweepTicks(w) : a.id === -15 ? workTime(w.personnel!.partner!) : a.id === -7 ? workTime(w.personnel!) : a.id === -1 ? unloadTicks(w) : 10),
        );
        if (a.id===-19) {
          root.position.x-=1.16*Math.cos(root.rotation.y);
          root.position.z+=1.16*Math.sin(root.rotation.y);
        }
        if (a.id===-1 && w.keeper?.cart) {
          const rise=ease((progress-.42)/.16);
          const side=(w.land[a.p].type==="觀景臺"?1-rise:0)+(w.land[to].type==="觀景臺"?rise:0);
          root.position.y+=.14*side;
          root.position.x+=.59*side;
        }
        let teaching = 0;
        if(a.id===-18){
          const stage=(w.amenities?.sites[a.p]?.kind==="鮮果攤"?1-progress:0)+(w.amenities?.sites[to]?.kind==="鮮果攤"?progress:0);
          root.position.x+=.72;
          root.position.z+=1.08*stage;
          if(a.job===a.p){
            root.rotation.y=Math.PI+.32;
            if(w.land[a.p].service) teaching=.48+.26*Math.sin((w.time+fraction)*.56);
          }
        }
        if (a.id === -9) {
          const rise=ease((progress-.42)/.16);
          const stage=(w.land[a.p].type==="觀景臺"?1-rise:0)+(w.land[to].type==="觀景臺"?rise:0);
          root.position.y+=.14*stage;
          root.position.x-=.83;
          root.position.z+=.48*(1-stage);
          if (a.job===a.p&&!a.path.length){
            root.rotation.y=1.25;
            const t=w.land[a.p].service;
            if(t)teaching=.36+.45*Math.sin(Math.PI*(t+fraction)/36);
          }
        }
        if (a.id===-17) root.position.x-=.45*(1-unload);
        if (a.id===-16) {root.position.x+=.56;root.position.z+=.6;}
        if (a.id === -8) root.position.z -= .72 * (1 - unload);
        if (a.id === -15) { root.position.z -= .56 * (1 - unload); root.position.x += .71 * (1 - unload); }
        if (a.id === -7) root.position.z += 0.82 * (1 - unload);
        // Separate the guard from the keeper even at their shared entrance.
        const exam = a.id===-4 && w.vet?.progress ? w.animals.find(b=>b.id===w.vet!.target) : undefined;
        const length = exam ? catalog[exam.species].length*growth(exam,w.time).scale : 0;
        if (a.id === -4 && length<=4) root.position.x -= 0.72 * (1 - unload);
        if (a.id === -2) {
          root.position.x += 0.72 * (1 - unload);
          const rescue = w.watch?.incident;
          if (rescue?.responding && a.p === rescue.post && !a.path.length) {
            const facing = position(rescue.outside).subtract(root.position);
            root.rotation.y = Math.atan2(facing.x, facing.z);
          }
        }
        if (visit && stationWork) {
          const facing = position(visit.site).subtract(root.position);
          root.rotation.y = Math.atan2(facing.x, facing.z);
        } else if(exam && length>4) {
          // Examine from the side of the adjacent tile, beyond the tusks or tail.
          const face = position(exam.p).subtract(position(a.p));
          face.y=0;
          face.normalize();
          const elapsed = w.vet!.progress + fraction;
          const remaining = (w.vet!.trained ? 20 : 40) - elapsed;
          const margin = Math.min(1,(length-4)/1.5) * ease(Math.min(elapsed,remaining)/4);
          root.position.x -= .72 * (1-unload) * (1-margin);
          root.position.x += face.z*1.16*margin + face.x*(1.48-1.27*margin)*unload;
          root.position.z -= face.x*1.16*margin - face.z*(1.48-1.27*margin)*unload;
          const aim=position(exam.p).subtract(root.position);
          root.rotation.y=Math.atan2(aim.x,aim.z);
        } else if (a.id === -8 && a.job !== null && a.work) {
          root.rotation.y=Math.PI + (w.land[a.p].house?.turn ?? 0)*Math.PI/2;
        } else if (a.job !== null && a.work) {
          const face = position(a.job).subtract(position(a.p));
          root.rotation.y = Math.atan2(face.x, face.z);
          face.y = 0;
          if(!handcart) root.position.addInPlace(face.normalize().scale(1.48 * unload));
        }
        const offset=vehicle && vehicle!=="提箱" ? (vehicle==="長軸車"?2.58:1.32) : 0;
        const axle = offset ? root.position.clone() : undefined;
        if(offset){
          root.position.x-=Math.sin(root.rotation.y)*offset;
          root.position.z-=Math.cos(root.rotation.y)*offset;
        }
        visual.pose!(
          progress * 3,
          !!a.path.length,
          false,
          unload,
          teaching,
          !!w.rainUntil,
          false, vehicle, a.id===-17 && "delivered" in a && !!a.delivered, handcart,
        );
        if (a.id === follow && !companion) {
          cam.target.copyFrom((axle??root.position).add(new V(0, 1, 0)));
          const vet = w.vet;
          if (a.id === -4 && vet?.target && vet.progress) {
            const patient = actors.get(vet.target)?.root.position;
            const weight =
              0.47 *
              ease(
                Math.min(vet.progress, (vet.trained ? 20 : 40) - vet.progress) /
                  5,
              );
            if (patient) V.LerpToRef(cam.target, patient, weight, cam.target);
          }
        }
      } else {
        const k = w.land[a.p].queue.indexOf(a.id);
        const deck = w.land[a.p].type === "觀景臺";
        const foot = a.walk ?? initialWalk(w, a);
        const sx = foot.x - foot.px,
          sz = foot.z - foot.pz;
        const stepLength = Math.hypot(sx, sz);
        root.position.x = foot.px + sx * fraction;
        root.position.z = foot.pz + sz * fraction;
        const stride = foot.metres - stepLength * (1 - fraction);
        const moving = stepLength > 0.025;
        if (moving) {
          dir.x = sx;
          dir.z = sz;
        }
        // Step onto the platform at its actual edge, not the cell centre.
        const nextDeck = w.land[to].type === "觀景臺";
        const rise = ease((progress - 0.42) / 0.16);
        root.position.y +=
          0.14 * ((deck ? 1 - rise : 0) + (nextDeck ? rise : 0));
        let reach = 0;
        if (k >= 0) {
          const watching = subjects.get(a.id);
          if (watching) {
            const aim = V.Lerp(
              position(watching.p),
              position(watching.path[0] ?? watching.p),
              watching.t,
            ).subtract(root.position);
            if (watching.climb) {
              const target = climbPose(watching.climb, fraction, growth(watching,w.time).scale);
              aim.x += target.x;
              aim.z += target.z;
            }
            root.rotation.y = Math.atan2(aim.x, aim.z);
          } else if (w.land[a.p].type === "驛站") {
            root.rotation.y = w.amenities?.sites[a.p]?0:Math.PI + (w.land[a.p].house?.turn ?? 0)*Math.PI/2;
          } else if (!deck) {
            const pose = counterPose(w, a, k, fraction);
            root.rotation.y = pose.yaw;
            if (!moving) reach = pose.reach;
          } else root.rotation.y = 0;
        }
        visual.pose!(
          stride,
          moving,
          deck && k === 0 && !moving,
          0,
          reach,
          !!w.rainUntil,
        );
      }
      // Guests walk offset from the centreline. Sample their actual feet
      // on the paved shoulder before applying any seat or lift overrides.
      if (!animal && grade(w.land, a.p, to))
        root.position.y = soilHeight(w.land, root.position.x, root.position.z);
      if (!animal && (rate || !visual.positioned) && a.path.length) {
        const yaw = Math.atan2(-dir.z, dir.x) + Math.PI / 2;
        const delta = yaw - root.rotation.y;
        const factor = visual.positioned
          ? 1 - Math.exp(-engine!.getDeltaTime() * 0.014 * rate)
          : 1;
        root.rotation.y +=
          Math.atan2(Math.sin(delta), Math.cos(delta)) * factor;
      }
      if ("budget" in a) {
        const seat = line?.onboard.indexOf(a.id) ?? -1;
        visual.blob.setEnabled(seat < 0);
        if (
          a.outing?.rest && !a.outing.detour &&
          w.land[a.p].queue[0] === a.id &&
          w.land[a.p].service > 5
        ) {
          const bench = position(a.p);
          root.position.set(
            bench.x + 0.58,
            bench.y + 0.54 - 0.88 * root.scaling.y,
            bench.z + 0.77,
          );
          root.rotation.y = Math.PI;
          visual.pose!(0, false, false, 0, 0, false, true);
          visual.blob.setEnabled(false);
        }
        if(a.refuge===a.p&&sheltered(w,a)){
          const i=w.guests.filter(g=>g.refuge===a.p).findIndex(g=>g.id===a.id),side=i%2?1:-1;
          const lot=w.shelters?.sites[a.p]?.lot,base=position(lot??a.p);
          const angle=lot===undefined?0:Math.atan2(x(lot)-x(a.p),z(lot)-z(a.p));
          const dx=side*1.057,dz=i<2?-.419:.419;
          root.position.set(base.x+dx*Math.cos(angle)+dz*Math.sin(angle),base.y+.586-.866*root.scaling.y,base.z+dz*Math.cos(angle)-dx*Math.sin(angle));
          root.rotation.y=angle-side*Math.PI/2;
          visual.pose!(0,false,false,0,0,false,true);
          visual.blob.setEnabled(false);
        }
        const basket=balloon?.seat(a.id);
        if(basket){
          visual.blob.setEnabled(false);
          root.position=basket;
          root.rotation.y=balloon!.yaw+Math.PI;
        }
        if (a.outing?.room?.arrived!==undefined) {
          const suite=position(a.p);
          root.position.set(suite.x+(a.outing.room.bed ? .73 : -.73),suite.y+3.06-.88*root.scaling.y,suite.z-.56);
          root.rotation.y=Math.PI;
          visual.pose!(0,false,false,0,0,false,true);
          visual.blob.setEnabled(false);
        }
        const chair=boat?.seat(a.id,root.scaling.y)??lift?.seat(a.id,root.scaling.y);
        if(chair){
          visual.blob.setEnabled(false);
          root.position=chair.position;
          root.rotation.y=chair.yaw;
          visual.pose!(0,false,false,0,0,false,!chair.standing);
        }
        if (seat >= 0 && bus) {
          root.position = bus.seat(seat, root.scaling.y);
          root.rotation.y = bus.yaw + Math.PI / 2;
          visual.pose!(0, false, false, 0, 0, !!w.rainUntil, true);
        }
      }
      visual.positioned = true;
    }
    if (!absent.size) pendingMotion.clear();
    for (const [id, a] of actors)
      if (!seen.has(id)) {
        a.instance?.dispose();
        a.root.dispose();
        actors.delete(id);
      }
    pool.sweep(pinned);
    scope?.update();
    flushGrass?.(w.time + fraction);
    if (framePair) {
      const first = actors.get(follow),
        second = actors.get(companion);
      const extra = school.slice(2).flatMap((id) => {
        const actor = actors.get(id);
        return actor ? [actor.root.position] : [];
      });
      if (
        first &&
        second &&
        (!school.length || extra.length === school.length - 2)
      )
        framePair(
          cam,
          first.root.position,
          second.root.position,
          engine!.getAspectRatio(cam),
          extra,
          first.root.rotation.y,
          pairSpread,
        );
      else if (!absent.size) focus(first ? follow : 0);
    }
    if (amenityTarget!==undefined && (cam.radius>13||V.DistanceSquared(position(amenityTarget),cam.target)>4||(w.vet?.clinic?.site!==amenityTarget&&!w.amenities?.sites[amenityTarget]&&!w.shelters?.sites[amenityTarget]&&w.shelters?.sites[w.land[amenityTarget]?.wingOf??-1]?.lot!==amenityTarget&&!w.canopy?.sites[amenityTarget])))amenityTarget=undefined;
    if (raining)
      drops.position.set(
        cam.target.x,
        -(((w.time + fraction) * 0.82) % 4),
        cam.target.z,
      );
    // Cut away the obstructing pavilion as a unit. The visitor and
    // facility simulations always run, regardless of camera visibility.
    const obstructs = (base: V, width: number, height: number) => {
      if (!follow && !scope && !mockup && amenityTarget===undefined) return false;
      const delta = base.subtract(cam.target);
      const along =
        delta.x * Math.cos(cam.alpha) + delta.z * Math.sin(cam.alpha);
      const across = Math.abs(
        delta.z * Math.cos(cam.alpha) - delta.x * Math.sin(cam.alpha),
      );
      return (
        along > 0 &&
        along < cam.radius * Math.sin(cam.beta) + width &&
        across < width &&
        Math.max(0, along - width) / Math.tan(cam.beta) - delta.y < height
      );
    };
    // Raise the portrait subject above the scrollable pedigree. Babylon
    // adds the view-space translation after orbiting, so the effective
    // eye is displaced down the camera up-axis by the same amount.
    const offsetY =
      portraitPanel && follow && !companion && !close
        ? cam.radius * Math.tan(cam.fov / 2) * 0.39
        : 0;
    // Centre the animal in the usable width between the two UI edges.
    const offsetX =
      follow && !companion && !close && (sidePanel || rightRail)
        ? cam.radius *
          Math.tan(cam.fov / 2) *
          engine!.getAspectRatio(cam) *
          (Math.min(0.43, sidePanel) * 0.87 - Math.min(0.32, rightRail))
        : 0;
    cam.targetScreenOffset.set(offsetX, offsetY);
    const eye = cam.target.add(
      new V(
        Math.cos(cam.alpha) * Math.sin(cam.beta),
        Math.cos(cam.beta),
        Math.sin(cam.alpha) * Math.sin(cam.beta),
      ).scale(cam.radius),
    );
    if (offsetX) {
      eye.x += offsetX * Math.sin(cam.alpha);
      eye.z -= offsetX * Math.cos(cam.alpha);
    }
    if (offsetY) {
      eye.x += offsetY * Math.cos(cam.beta) * Math.cos(cam.alpha);
      eye.z += offsetY * Math.cos(cam.beta) * Math.sin(cam.alpha);
      eye.y -= offsetY * Math.sin(cam.beta);
    }
    if (cutReeds || cutMeadow || cutRush || cutShore) {
      const tracked = actors.get(scope?.id || follow);
      const tip = tracked?.bite?.tip() ?? tracked?.lip?.();
      const feed = tracked?.ration?.isEnabled() ? tracked.ration.position : undefined;
      const occluded = (lo: V, hi: V) => {
        if (hi.y - lo.y < 0.1) return false;
        return blocksSight(eye, cam.target, lo, hi) ||
          !!(tip && blocksSight(eye, tip, lo, hi)) ||
          !!(feed && blocksSight(eye, feed, lo, hi));
      };
      trimPlants = () => {
        const planes = scene.shadowsEnabled ? null : scene.frustumPlanes;
        if (cutShore?.(planes, false, tracked?.ration ? occluded : undefined))
          cache?.invalidate();
        if (
          cutRush?.(
            planes,
            false,
            tracked
              ? (lo, hi) =>
                  occluded(lo, hi) ||
                  (eye.x > lo.x - 0.27 &&
                    eye.x < hi.x + 0.27 &&
                    eye.y > lo.y - 0.27 &&
                    eye.y < hi.y + 0.27 &&
                    eye.z > lo.z - 0.27 &&
                    eye.z < hi.z + 0.27)
              : undefined,
          )
        )
          cache?.invalidate();
        const range = [10, 14, 17, 7][setting];
        if (
          cutMeadow?.(planes, false, (lo, hi) => {
            const dx = Math.max(0, lo.x - eye.x, eye.x - hi.x);
            const dy = Math.max(0, lo.y - eye.y, eye.y - hi.y);
            const dz = Math.max(0, lo.z - eye.z, eye.z - hi.z);
            return dx * dx + dy * dy + dz * dz > range * range;
          })
        )
          cache?.invalidate();
        if (cutReeds?.(planes, false, tracked ? occluded : undefined, eye))
          cache?.invalidate();
      };
    } else trimPlants = undefined;
    if (w.keeper) {
      const worker = actors.get(-1)!.root;
      worker.setEnabled(
        follow === -1 || !obstructs(worker.position, 0.78, 1.9),
      );
    }
    drawDepot(w);
    drawInstitute(w);
    drawCourier(null,actors.get(-19)?.root,undefined,w.depot?.courier?.qty);
    drawCart(w.keeper,actors.get(-1)?.root,w.depot?.relay);
    if (
      inspected !== undefined &&
      (cam.radius > 13 ||
        V.DistanceSquared(position(inspected), cam.target) > 4)
    )
      inspected = undefined;
    for (const [p, parts] of facilities) {
      const visible =
        mockup?.metadata === p
          ? false
          : scope
            ? p !== scope.tile
            : p===amenityTarget || (!!w.canopy?.sites[p] && w.animals.some(a=>a.id===follow&&(a.p===p||a.climb?.cross?.to===p))) || (!!w.treetop && !!underBridge(w,p) && w.animals.some(a=>a.id===follow&&a.climb?.cross)) || !obstructs(position(p), mockup ? 4.2 : 2.5, 3.8);
      if (w.cleaning) bins.get(p)?.(w,visible||p===inspected);
      tills.get(p)?.(w,visible,fraction);
      for (const m of parts) {
        const inside = p === inspected;
        const low = interiors.get(m);
        if (low !== undefined) {
          const count = inside ? low : m.getTotalIndices();
          if (m.subMeshes[0].indexCount !== count) {
            m.subMeshes[0].indexCount = count;
            cache?.invalidate();
          }
        }
        const show =
          visible && (!inside || (low !== 0 && m.name !== "nameboard"));
        if (m.isVisible !== show) {
          m.isVisible = show;
          cache?.invalidate();
        }
      }
    }
    for (const g of w.guests) {
      const root = actors.get(g.id)!.root;
      root.setEnabled(
        !(w.amenities?.sites[g.p]?.kind==="公廁" && w.land[g.p].queue[0]===g.id && w.land[g.p].service>3) &&
        (g.p===amenityTarget || (amenityTarget!==undefined&&w.shelters?.sites[g.p]?.lot===amenityTarget) || w.boat?.line?.riders.includes(g.id) || w.balloon?.line?.riders.includes(g.id) || line?.onboard.includes(g.id) || w.cable?.line?.riders.some(r=>r.includes(g.id)) || !obstructs(root.position, 0.78, 1.9)),
      );
    }
    // Cut away foreground trunks only in tracking view. Habitat and game
    // sight tests remain unchanged. Re-evaluate after every orbit and move.
    for (const [p, t] of localTrees) {
      let visible = true;
      if (follow || scope) {
        // In portrait the fitted orbit can end inside a crown whose trunk
        // is behind the camera. Test the transformed leaf bounds as well.
        t.computeWorldMatrix();
        const bounds = t.getBoundingInfo().boundingBox;
        if (bounds.intersectsPoint(eye)) visible = false;
        const offset = position(p).addInPlace(t.position).subtract(cam.target);
        const along =
          offset.x * Math.cos(cam.alpha) + offset.z * Math.sin(cam.alpha);
        const across = Math.abs(
          offset.z * Math.cos(cam.alpha) - offset.x * Math.sin(cam.alpha),
        );
        const height = along / Math.tan(cam.beta) - offset.y;
        if (
          along > -0.15 &&
          along < cam.radius * Math.sin(cam.beta) + 0.4 &&
          height < 6 * t.scaling.y &&
          across < (height > 2.4 * t.scaling.y ? 2.5 : 1.2)
        )
          visible = false;
      }
      if (t.isVisible !== visible) {
        t.isVisible = visible;
        cache?.invalidate();
      }
    }
    const edgeOrbit =
      cam.radius <= 13 && Math.max(Math.abs(eye.x), Math.abs(eye.z)) > 19;
    if (edgeOrbit || clippingFringe) {
      const dx = eye.x - cam.target.x,
        dz = eye.z - cam.target.z;
      const length2 = dx * dx + dz * dz;
      for (const tree of fringe) {
        let visible = true;
        if (edgeOrbit) {
          const x = tree.position.x - cam.target.x,
            z = tree.position.z - cam.target.z;
          const t = Math.min(
            1,
            Math.max(0, (x * dx + z * dz) / Math.max(0.001, length2)),
          );
          const width = 3.1 * tree.scaling.x + 1.3;
          if (
            t > 0 &&
            (x - t * dx) ** 2 + (z - t * dz) ** 2 < width * width &&
            cam.target.y + t * (eye.y - cam.target.y) <
              tree.position.y + 10 * tree.scaling.y
          )
            visible = false;
        }
        if (tree.isVisible !== visible) {
          tree.isVisible = visible;
          cache?.invalidate();
        }
      }
      clippingFringe = edgeOrbit;
    }
    // Preserve mist on the horizon without washing out the management view.
    scene.fogDensity =
      (mist ? 0.021 : raining ? 0.028 : 0.012) / Math.max(1, cam.radius / 26);
    pan();
    ripple.uOffset = w.time * 0.0009;
    normalMap.vOffset = (w.time + fraction) * 0.0018;
    normalMap.uOffset = (w.time + fraction) * 0.00034;
    lens.update();
    scene.render();
  }
  window.addEventListener("resize", () => {
    const prior =
      !follow &&
      !scope &&
      overview(world(), engine!.getAspectRatio(cam), cam.beta, normalFov);
    const automatic =
      prior &&
      Math.abs(cam.alpha + Math.PI / 2) < 0.0001 &&
      Math.abs(cam.beta - 0.67) < 0.0001 &&
      Math.abs(cam.radius - prior.radius) < 0.01 &&
      Math.abs(cam.target.x - prior.tx) < 0.01 &&
      Math.abs(cam.target.z - prior.tz) < 0.01;
    engine.resize();
    if (automatic) focus();
  });
  let setting = initialQuality(innerWidth);
  // Keep animal skin and normal map sampling intact in all four modes.
  const sceneryMaps = [
    leaves,
    needles,
    groundShade.texture,
    bed.diffuseTexture,
    floorTexture,
    ripple,
    normalMap,
  ];
  function quality(level: number) {
    const mode = presets[level];
    if (!mode) return;
    setting = level;
    setGroundDetail(mode.shadows, mode.filter);
    for (const texture of sceneryMaps)
      texture.anisotropicFilteringLevel = mode.filter;
    cache?.invalidate();
    if (mode.shadows) cull.reset();
    if (scene.shadowsEnabled !== mode.shadows) {
      scene.shadowsEnabled = mode.shadows;
      if (!raining) refreshShade();
    }
    engine!.setHardwareScalingLevel(mode.scale);
    engine!.resize();
  }
  quality(setting);
  return {
    initialFraction: initialPose.fraction,
    lens,
    atDeck,
    visitSite,
    previewHouse,
    get scope() {
      return scope;
    },
    get setting() {
      return setting;
    },
    get close() {
      return close;
    },
    get inspectingPond() { return inspectingPond; },
    get school() {
      return school as readonly number[];
    },
    lessonPoint(tile:number) {
      return V.Project(position(tile), Matrix.IdentityReadOnly, scene.getTransformMatrix(),
        cam.viewport.toGlobal(innerWidth,innerHeight));
    },
    schoolPoints(width: number, height: number) {
      const viewport = cam.viewport.toGlobal(width, height);
      return school.flatMap((id) => {
        const actor = actors.get(id);
        if (!actor) return [];
        const { x, y, z } = V.Project(
          actor.root.position,
          Matrix.IdentityReadOnly,
          scene.getTransformMatrix(),
          viewport,
        );
        return z >= 0 &&
          z <= 1 &&
          x > 0 &&
          x < width &&
          y > 0 &&
          y < height
          ? [{ id, x, y }]
          : [];
      });
    },
    get companion() {
      return companion;
    },
    cache,
    weather,
    quality,
    draw,
    engine,
    scene,
    rebuild,
    district(tile:number){
      focus();cam.target.copyFrom(position(tile));cam.radius=39;cam.beta=.55;cam.alpha=-Math.PI/2;
    },
    focus,
    board,
    get following() { return follow; },
    get highlightFlight(){return highlightFlight},
    toggleFlight(){highlightFlight=!highlightFlight;cache?.invalidate()},
    get highlightFish(){return highlightFish},
    toggleFish(){highlightFish=!highlightFish;cache?.invalidate()},
    light,
    cam,
    position,
    motion() {
      return world().animals.flatMap((a) => {
        const visual = actors.get(a.id);
        const hint = visual
          ? { turn: visual.steer.snapshot(), phase: visual.phase }
          : pendingMotion.get(a.id);
        return hint?.turn
          ? [
              {
                id: a.id,
                species: a.species,
                p: a.p,
                to: a.path[0] ?? null,
                ...hint,
              },
            ]
          : [];
      });
    },
    structures,
    modelStatus,
    retryModels() {
      pool.retry();
    },
    residentModels() {
      return [...libraries.keys()];
    },
    reset(raw?: unknown) {
      const restored = restoreMotion(world(), raw);
      pendingMotion = restored.saved;
      for (const a of actors.values()) {
        a.instance?.dispose();
        a.root.dispose();
      }
      actors.clear();
      absent.clear();
      degraded.clear();
      const next = residents();
      pool.retain(next);
      for (const asset of next) pool.request(asset + "-far");
      focus();
      rebuild();
      return restored.fraction;
    },
  };
}
