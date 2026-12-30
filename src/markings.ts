import {hasScutes,elderScutes} from "./scuteAge.ts";
import { pondFish, freshwaterAge } from "./freshwaterAge.ts";
import { marineAge, reefAge } from "./marineAge.ts";
import {elderCrown,hasCrown} from "./elderCrown.ts";
import { isPrimate } from "./primates.ts";
import { isElephant } from "./elephants.ts";
import { isDromaeosaur, dromaeosaurModels } from "./dromaeosaurs.ts";
import { isBeakedGrazer, grazerModels } from "./ceratopsians.ts";
import { isTerrapin, terrapinModels } from "./terrapins.ts";
import { isPterosaur, pterosaurModels } from "./pterosaurs.ts";
import { isCetacean } from "./cetaceans.ts";
import { marineModels, isAirBreather } from "./ichthyosaurs.ts";
import { reefModels, isBenthos } from "./catsharks.ts";
import { isFelid } from "./felids.ts";
import { isDenMammal, burrows } from "./foxes.ts";
import { isPermian } from "./permian.ts";
import { isPercid, percidModels } from "./school.ts";
import { isBovid } from "./bovids.ts";
import { isGrazer, isCervid, isEquid } from "./equids.ts";
import { spawning, type Display } from "./nuptial.ts";
import raptors from "./raptors.json" with { type: "json" };
import { isSalmonid, stock } from "./school.ts";
import { tint, type Pattern } from "./pigment.ts";
import { Geometry, VertexBuffer, type Mesh } from "@babylonjs/core";
import type { Species } from "./world.ts";
import { neutralUV, neutralSample } from "./atlas.ts";
import salmonids from "./salmonids.json" with { type: "json" };
// Authored in the common 789 mm fish frame. These are art-direction
// controls for the juvenile coat, independent of adult spawning colours.
const parr = stock("parr");
const clamp = (n: number) => Math.max(0, Math.min(1, n));
function blend(lo: number, hi: number, t: number) {
  const u = clamp((t - lo) / (hi - lo));
  return u * u * (3 - 2 * u);
}
function parrShade(
  species: keyof typeof salmonids,
  x: number,
  y: number,
  z: number,
) {
  const p = salmonids[species],
    c = parr[species];
  const unit = 0.789 / p.length;
  x *= unit;
  y *= unit;
  // Stop behind the operculum. The narrow tail wrist carries smaller marks.
  const end = p.cranium.gill - 0.028;
  if (x <= -0.245 || x >= end) return 0;
  const phase = p.seed * 0.173 + Math.sign(z) * 0.39;
  const row = ((x + 0.245) / (end + 0.245)) * c.count;
  const s = row + 0.13 * Math.sin(row * 1.83 + phase) + y * c.tilt * 22;
  if (s <= 0 || s >= c.count) return 0;
  const i = Math.floor(s),
    jitter = Math.sin(phase + 2.37 * i);
  const dx = (s - i - 0.5) / (c.width * (1 + 0.16 * jitter));
  const dy =
    (y - c.center - 0.006 * Math.cos(phase + 3.81 * i)) /
    (c.height * (0.55 + 0.45 * blend(-0.245, -0.06, x)) * (1 - 0.12 * jitter));
  return (
    c.ink *
    blend(1.22, 0.19, dx * dx + dy * dy) *
    (0.9 + 0.1 * Math.sin(phase + i * 4.16))
  );
}

// Vertex coordinates are in the undistorted, local GLB bind pose.
// The colour buffer multiplies the albedo map in linear space.
export function mark(
  species: Species,
  x: number,
  y: number,
  z: number,
  r: number,
  g: number,
  b: number,
  u = 0,
  v = 0,
) {
  const grain = Math.sin(105 * x + 35 * y - 61 * z) * 0.5 + 0.5;
  const light = (r + g + b) / 3;
  if (isDromaeosaur(species)) {
    const L=dromaeosaurModels[species].length;
    const fleck=.88+.14*Math.sin((x*94+y*21+z*27)/L)*blend(.12,.25,y/L);
    return [r*(fleck+.063),g*fleck,b*fleck];
  }
  if (isBeakedGrazer(species)) {
    const L=grazerModels[species].length;
    const stripe=.81+.179*Math.sin((x*94+y*15+z*17)/L)*blend(.15,.28,y/L);
    return [r*stripe,g*stripe,b*(stripe+.15)];
  }
  if (isTerrapin(species)) {
    const spot=.91+.12*Math.sin((x*67+y*91)/terrapinModels[species].length);
    return [r*spot,g*(spot+.1),b*.85];
  }
  if (isPterosaur(species)) {
    const u = Math.abs(z) * 3.5 / pterosaurModels[species].span;
    const dapple = .79 + .12 * Math.cos(25 * u + 19 * x);
    return [r * dapple, g * dapple, b * (dapple + .127)];
  }
  if (isCetacean(species)) {
    // Calves have a softer contrast and faint transient fetal folds.
    const u = x / marineModels[species].length;
    const flank = blend(-.34,-.16,u)*blend(.19,.05,u);
    const fold = .043*flank*blend(.81,.99,Math.cos(93*u));
    return [r*(.746+fold),g*(.807+fold),b*(.883+fold)];
  }
  if (isAirBreather(species)) {
    const h = y / marineModels[species].length;
    const u = x / marineModels[species].length;
    const band = blend(-.045,.01,h)*blend(-.4,.76,Math.cos(u*67+h*19));
    return [r*(1-.26*band),g*(1-.19*band),b*(1-.11*band)];
  }
  if (isBenthos(species)) {
    // Broad juvenile dorsal saddles fade independently of adult coat inheritance.
    const u = 0.45 - x / reefModels[species].length;
    const shade =
      0.31 *
      blend(-0.011, 0.009, y) *
      blend(-0.4, 0.65, Math.cos(u * 55.3 + z * 18));
    return [r * (1 - shade), g * (1 - shade), b * (1.06 - shade)];
  }
  if (isPercid(species)) {
    const silver =
      blend(-0.23, -0.09, (x * 0.789) / percidModels[species].length) *
      blend(0.09, 0.03, y);
    return [
      r * (1 - 0.18 * silver),
      g * (1 - 0.08 * silver),
      b * (1 + 0.15 * silver),
    ];
  }
  if (isSalmonid(species)) {
    const shade = parrShade(species, x, y, z);
    return [r * (1 - shade), g * (1 - shade * 0.84), b * (1 - shade * 0.57)];
  }
  if (isBovid(species)) {
    // Juvenile ochre coat before the adult flank bars and mask develop.
    const f = .73 * blend(.27,.56,y);
    return [r+(.57-r)*f,g+(.296-g)*f,b+(.105-b)*f];
  }
  if (isCervid(species)) {
    const flank =
      blend(-0.71, -0.53, x) *
      blend(0.64, 0.45, x) *
      blend(0.87, 0.94, y) *
      blend(1.32, 1.24, y);
    const spot =
      flank *
      blend(
        1.25,
        1.85,
        Math.cos(51 * x + 3 * Math.sin(14 * y)) + Math.sin(74 * y + 2 * x),
      );
    return [
      r * 1.12 + spot * 0.51,
      g * 0.9 + spot * 0.59,
      b * 0.72 + spot * 0.48,
    ];
  }
  if (isGrazer(species) && species !== "普氏野馬")
    return [r * 1.08, g * 0.91, b * 0.74];
  if (isFelid(species)) {
    const shade=species==="美洲獅" ? 1-.49*blend(.33,.53,y)*blend(.73,.99,Math.cos(26*x+4*Math.sin(9*y))*Math.cos(23*y+7*z)) : .854;
    return [r*shade,g*shade,b*(shade+.083)];
  }
  if (isDenMammal(species))
    return species === "赤狐"
      ? [r * 0.56, g * 0.66, b * 0.89]
      : [r * 0.52, g * 0.56, b * 0.61];
  if (isPermian(species)) {
    if (x > 0.88 || y < 0.08) return [r, g, b];
    const k =
      y > 0.69
        ? 0.59 + 0.14 * grain
        : 0.87 + 0.28 * Math.cos(29 * x + 12 * y) * Math.sin(27 * y);
    return [r * k, g * k * 1.09, b * k * 1.13];
  }
  switch (species) {
    case "古巴鱷":
    case "馬來長吻鱷": {
      if(x>.88 || y<.11)return [r,g,b];
      if(species==="古巴鱷"){
        const spots=clamp((Math.cos(39*x+5*y)+Math.sin(37*z-24*y)-.59)*1.45);
        return [r+.45*spots,g+.31*spots,b+.048*spots];
      }
      const bands=clamp((Math.sin(13*x+2*Math.sin(8*z)+6*y)-.03)*1.54);
      return [r*(1-.73*bands),g*(1-.68*bands),b*(1-.51*bands)];
    }
    case "密西西比短吻鱷":
    case "澳洲淡水鱷": {
      if (x > 0.88 || y < 0.11) return [r,g,b];
      const broad=species==="密西西比短吻鱷";
      const bar=Math.sin((broad?17:23)*x+1.23*Math.sin(12*z)+3*y);
      const k=Math.max(0,Math.min(1,(bar-.44)*3))*(.9+.1*grain);
      return broad?[r+.39*k,g+.29*k,b+.068*k]:[r*(1-.76*k),g*(1-.78*k),b*(1-.63*k)];
    }
    case "灣鱷": {
      if (x > 0.88 || y < 0.11) return [r, g, b];
      const bands = Math.sin(19 * x + 1.4 * Math.sin(14 * z) + 5 * y);
      const k = bands > 0.24 ? 0.43 : 1.64 + 0.22 * grain;
      return [r * k * 1.17, g * k, b * k * 0.72];
    }
    case "異齒龍": {
      // Reconstructed colouring only. A muted sail and dappled juvenile flank.
      const k =
        y > 0.67
          ? 0.6 + 0.23 * grain
          : 0.96 + 0.32 * Math.cos(27 * x + 10 * y) * Math.sin(29 * y);
      return [r * k, g * k * 1.08, b * k * 1.19];
    }
    case "白腹海鵰":
    case "黑鳶":
    case "哈斯特鷹": {
      if (y < 0.16 || light < 0.016 || (r > g * 1.9 && g > b * 3.1))
        return [r, g, b];
      const k =
        (species === "白腹海鵰"
          ? Math.min(0.26, light * 0.42)
          : light * (species === "黑鳶" ? 1.25 : 1.05)) *
        (0.83 + grain * 0.31);
      // Blender flips V on export. The distal ends of individual vanes
      // occupy the upper edge of the right atlas panel at all three LODs.
      const tip = u > 0.501 ? Math.max(0, 1 - v * 5) : 0;
      const fleck =
        tip *
        tip *
        (0.56 + 0.44 * grain) *
        (species === "黑鳶" ? 0.21 : species === "白腹海鵰" ? 0.14 : 0.095);
      return [
        k * 1.32 + fleck,
        k * 0.84 + fleck * 0.78,
        k * 0.46 + fleck * 0.44,
      ];
    }
    case "普氏野馬": {
      // A buff first coat. Keep a dark spinal stripe and the black foot,
      // with lighter hair on the cannon above the hoof and below the knee.
      const hair = blend(0.1, 0.22, y) * blend(1.32, 1.03, x);
      const leg = hair * blend(0.72, 0.3, y);
      const crest = blend(1.12, 1.35, y) * blend(0.108, 0.016, Math.abs(z));
      const coat = hair * (1 - crest) * blend(-1.11, -0.78, x);
      const down = coat * (0.13 + 0.035 * grain) + leg * 0.18;
      return [
        r * (1 + 0.14 * coat) + down,
        g * (1 + 0.25 * coat) + down * 0.74,
        b * (1 + 0.41 * coat) + down * 0.44,
      ];
    }
    case "歐鯽": {
      // Juvenile crucian carp carry a dark blotch on the caudal peduncle.
      const spot = blend(.001,.00024,(x+.113)**2+(y-.002)**2);
      return [r*(.88-.7*spot),g*(.96-.73*spot),b*(1.12-.8*spot)];
    }
    case "草魚": {
      const gleam = blend(.075,.008,Math.abs(y))*blend(.37,.22,x);
      return [r*(1-.13*gleam),g*(1+.08*gleam),b*(1+.22*gleam)];
    }
    case "錦鯉": {
      // Cool silver flanks shade into a honey crown. The existing Kohaku
      // albedo still supplies each scale, red saddle and operculum.
      const shoulder = blend(-0.27, -0.11, x) * blend(0.34, 0.2, x);
      const mantle =
        shoulder * blend(-0.025, 0.094, y + 0.008 * Math.sin(54 * x + 31 * z));
      const pearl = shoulder * blend(0.066, 0.008, Math.abs(y + 0.017));
      return [
        r * (1 - 0.12 * mantle - 0.2 * pearl),
        g * (1 - 0.26 * mantle - 0.05 * pearl),
        b * (1 - 0.51 * mantle),
      ];
    }
  }
}

// The asset container owns the rig for the lifetime of this scene. Borrow
// immutable vertex streams with separate descriptors. Babylon rebinds morph
// targets when applying the geometry, and owns each GPU index buffer.
function paintedSurface(base: Geometry, key: number, rgba: Uint16Array | Float32Array) {
  const geometry = new Geometry(base.id + "-coat-" + key, base.getScene());
  const engine = base.getEngine();
  geometry.setIndices(base.getIndices()!);
  for (const kind of base.getVerticesDataKinds()) {
    if (
      kind === "color" ||
      /^(position|normal|tangent|uv2?_|color)\d+$/.test(kind)
    )
      continue;
    const v = base.getVertexBuffer(kind)!;
    geometry.setVerticesBuffer(
      new VertexBuffer(engine, v.getWrapperBuffer(), kind, {
        useBytes: true,
        stride: v.byteStride,
        offset: v.byteOffset,
        size: v.getSize(),
        type: v.type,
        normalized: v.normalized,
        takeBufferOwnership: false,
      }),
      base.getTotalVertices(),
    );
  }
  geometry.setVerticesBuffer(
    new VertexBuffer(engine, rgba, "color", {
      size: 4,
      stride: 4,
      type: rgba instanceof Uint16Array ? VertexBuffer.UNSIGNED_SHORT : VertexBuffer.FLOAT,
      normalized: rgba instanceof Uint16Array,
    }),
  );
  return geometry;
}

const variants = new WeakMap<Geometry, Map<number, Geometry>>();
// In the common den-mammal bind pose +X points to the nose. Leave the
// neutral atlas (eyes, claws, mouth) and the inherited body pattern alone.
// The three ungulate rigs share forward +X but their face masks and
// muzzle profiles differ. Keep horn/ear tips and neutral UVs untouched.
function frostFace(species: Species, x: number, y: number, z: number, rgb: number[]) {
  if (x < .94 || y < 1.05 || y > 1.83) return;
  const horse = isEquid(species);
  const cheek = blend(.94, 1.15, x) * blend(1.83, 1.64, y);
  const grain = .78 + .14*Math.sin(93*x + 87*y + 47*z) + .08*Math.cos(121*y - 39*z);
  const jaw = blend(horse ? 1.16 : 1.12, 1.37, x) * blend(1.68, 1.42, y);
  const brow = blend(1.36, 1.55, y) * blend(1.38, 1.19, x) * blend(.015, .086, Math.abs(z));
  const weight = grain * cheek * Math.max(.72*jaw, .54*brow) * blend(1.05, 1.24, y);
  const target = .36 + .42*(.3*rgb[0]+.6*rgb[1]+.1*rgb[2]);
  const f = isBovid(species) ? weight*.74 : weight;
  rgb[0] += (target-rgb[0])*f;
  rgb[1] += (target*.97-rgb[1])*f;
  rgb[2] += (target*.9-rgb[2])*f;
}
// Vertex buffers face +X before the root transform. Macaques are exported at 1/4 sculpt scale.
// Art-directed age cues in bind space follow the existing skin weights.
function elderFace(species: Species, x: number, y: number, z: number, rgb: number[]) {
  const side = Math.abs(x);
  if (isPrimate(species)) {
    const u = 4 * side, h = 4 * y, front = 4 * z;
    if (front < .72 || front > 1.18 || h < .96 || h > 1.64) return;
    const cheek = blend(.11,.21,u)*blend(1.38,1.21,h)*blend(.96,1.12,h);
    const brow = blend(1.34,1.48,h)*blend(1.64,1.51,h);
    const ear = blend(.235,.272,u)*blend(1.15,1.26,h)*blend(1.1,.99,front);
    const ruff = blend(.72,.91,front)*blend(1.18,1.104,front)*(1-ear);
    const grain = .75 + .16*Math.sin(97*u+59*h) + .09*Math.cos(135*h-44*front);
    const amount = ruff * Math.max(cheek,brow*.82) * grain;
    const light = species==="獅尾獼猴" ? .79 : species==="日本獼猴" ? .71 : .63;
    rgb[0]+=(light-rgb[0])*amount;
    rgb[1]+=(light*.96-rgb[1])*amount;
    rgb[2]+=(light*.88-rgb[2])*amount;
    return;
  }
  if (z < .76 || y < .55 || y > 3.6) return;
  const ear = blend(.54,.79,side)*blend(.76,1.35,z)*blend(2.05,1.81,z)*blend(1.44,2.2,y);
  const trunk = blend(2.39,2.68,z)*blend(.42,.22,side)*blend(.55,1.05,y);
  const crown = blend(2.52,2.97,y)*blend(1.32,1.89,z);
  const grain = Math.sin(38*x-14*z)+Math.cos(51*y)+.42*Math.sin(22*z+11*x);
  if (species==="亞洲象") {
    // Extend the factory's warm mottling along the trunk and ear margins.
    const f = Math.max(ear,trunk,crown*.48)*(.14+.61*blend(-.47,1.21,grain));
    rgb[0]+=(.574-rgb[0])*f;
    rgb[1]+=(.315-rgb[1])*f;
    rgb[2]+=(.225-rgb[2])*f;
  } else if (species==="長毛象") {
    const f = Math.max(crown,ear*.34,trunk*.19)*(.47+.084*grain);
    rgb[0]+=(.52-rgb[0])*f;
    rgb[1]+=(.386-rgb[1])*f;
    rgb[2]+=(.278-rgb[2])*f;
  } else {
    const f = Math.max(ear,crown*.6,trunk*.52)*(.31+.09*grain);
    rgb[0]+=(.429-rgb[0])*f;
    rgb[1]+=(.398-rgb[1])*f;
    rgb[2]+=(.361-rgb[2])*f;
  }
}
// Feather colour only. Restore the shared 3.5 m sculpt coordinates after export.
function mantle(species:keyof typeof raptors,x:number,y:number,z:number,rgb:number[]) {
  const scale=3.5/raptors[species].span;
  const front=x*scale, height=y*scale, side=Math.abs(z)*scale;
  if(front<.39 || height<.37 || side>.21)return;
  const nape=blend(.39,.66,front)*blend(.81,.69,front)*blend(.38,.57,height);
  const crown=blend(.6,.76,front)*blend(.57,.68,height);
  const grain=.5+.5*Math.cos(139*side+26*height+14*front+Math.sin(64*front));
  const sea=species==="白腹海鵰", kite=species==="黑鳶";
  const amount=Math.max(nape,sea?.23*crown:crown)*blend(.21,.125,side)*
    (sea?.56+.29*grain:kite?.36+.42*grain:.15+.64*grain**2);
  const target=sea?[.45,.397,.332]:kite?[.64,.53,.375]:[.58,.481,.36];
  for(let c=0;c<3;c++)rgb[c]+=(target[c]-rgb[c])*amount;
}
// Only the left atlas island contains the long-tailed pterosaur body.
function nape(species: keyof typeof pterosaurModels, x:number, y:number, z:number, rgb:number[]) {
  const {span,head}=pterosaurModels[species];
  const scale=3.5/span, front=x*scale, h=y*scale, side=Math.abs(z)*scale;
  if(front<.26 || front>.87 || h<.395 || side>.2)return;
  const hood=blend(.26,.53,front)*blend(.87,.68,front)*blend(.395,.61,h);
  const stripe=.5+.5*Math.sin(68*front-49*h+95*side+Math.cos(22*front));
  const fade=hood*(.39+.36*stripe)*blend(.2,.14,side);
  for(let j=0;j<3;j++){
    const target=.57-.062*j+.39*head[j];
    rgb[j]+=Math.max(0,target-rgb[j])*fade;
  }
}
function silver(species:Species, x:number,y:number,z:number,rgb:number[]){
  if(species in raptors)return mantle(species as keyof typeof raptors,x,y,z,rgb);
  if(isPrimate(species)||isElephant(species))return elderFace(species,z,y,x,rgb);
  if(!isDenMammal(species))return frostFace(species,x,y,z,rgb);
  const front=x/burrows[species].lip;
  if(front<.57 || y<.95 || y>1.55)return;
  const muzzle=blend(.72,.97,front)*blend(1.49,1.27,y);
  const brow=blend(.59,.79,front)*blend(.97,.85,front)*blend(1.24,1.38,y)*blend(1.54,1.4,y);
  const grain=.78+.14*Math.sin(81*x+57*y+34*z)+.08*Math.cos(107*y-37*z);
  const amount=Math.max(muzzle*.69,brow*.45)*grain*blend(.95,1.12,y);
  const light=.34+.43*(rgb[0]*.3+rgb[1]*.6+rgb[2]*.1);
  rgb[0]+=(light-rgb[0])*amount;
  rgb[1]+=(light*.97-rgb[1])*amount;
  rgb[2]+=(light*.91-rgb[2])*amount;
}
export function coat(mesh: Mesh, species: Species, variant: Pattern) {
  const base = mesh.geometry!;
  const cache = variants.get(base) ?? new Map<number, Geometry>();
  variants.set(base, cache);
  // Neutral atlas samples carry anatomy, not fleece or flank pigment.
  // Fin display during breeding is applied separately below.
  const neutral =
    species in raptors || isPterosaur(species) || isTerrapin(species) || isBeakedGrazer(species) || isDromaeosaur(species)
      ? neutralUV.plumage
      : isDenMammal(species) || isGrazer(species)
        ? neutralUV.equid
        : species === "歐鯽" || species === "草魚" ||
            species === "錦鯉" ||
            isSalmonid(species) ||
            isPercid(species) ||
            isAirBreather(species) ||
            isBenthos(species)
          ? neutralUV.fish
          : null;
  let state = -1;
  return (remaining: number, display: Display = 0, senior=false, seasonBand=0) => {
    const band = remaining <= 0 ? 0 : remaining <= 0.48 ? 1 : 2;
    const role = !band && isSalmonid(species) ? display : 0;
    const crown = senior && !band && hasCrown(species);
    const marine = senior && !band && (isAirBreather(species) || isBenthos(species));
    const fresh = senior && !band && pondFish(species);
    const scutes = senior && !band && hasScutes(species);
    const grey = senior && !band && (scutes || fresh || marine || crown || isPterosaur(species) || species in raptors || isDenMammal(species) || isEquid(species) || isCervid(species) || isBovid(species) || isPrimate(species) || isElephant(species));
    const key = variant * 3 + band + 9 * role + (grey?27:0) + seasonBand*54;
    if (key === state) return;
    const previous = mesh.geometry!;
    let next = key ? cache.get(key) : base;
    if (!next || next.isDisposed()) {
      const sea = fresh ? freshwaterAge(species) : !marine ? undefined : isAirBreather(species) ? marineAge(species) : isBenthos(species) ? reefAge(species) : undefined;
      const pos = base.getVerticesData("position")!,
        color = base.getVerticesData("color")!,
        uv = neutral ? base.getVerticesData("uv") : null;
      const channels = color.length / (pos.length / 3),
        weight = band === 1 ? 0.44 : 1;
      if (channels !== 3 && channels !== 4)
        throw Error("育成模型頂點色格式錯誤");
      // Always RGBA for WebGPU format alignment, even for the RGB far LOD.
      // Some source meshes have highlights above 1 (notably the far alligator eye).
      // Preserve the untouched adult channels when adding dorsal markings.
      const wide = scutes && !variant && color.some(value => value > 1 || value < 0);
      const rgba = wide ? new Float32Array((pos.length / 3)*4) : new Uint16Array((pos.length / 3) * 4);
      for (let i = 0, j = 0; i < pos.length; i += 3, j += channels) {
        const u = uv?.[(i / 3) * 2] ?? 0,
          v = uv?.[(i / 3) * 2 + 1] ?? 0;
        const bare = neutral && neutralSample(neutral, u, v);
        const c =
          band && !bare
            ? mark(
                species,
                pos[i],
                pos[i + 1],
                pos[i + 2],
                color[j],
                color[j + 1],
                color[j + 2],
                u,
                v,
              )
            : [color[j], color[j + 1], color[j + 2]];
        const rgb = bare
          ? c
          : tint(
              species,
              variant,
              pos[i],
              pos[i + 1],
              pos[i + 2],
              color[j] + weight * (c[0] - color[j]),
              color[j + 1] + weight * (c[1] - color[j + 1]),
              color[j + 2] + weight * (c[2] - color[j + 2]),
            );
        // Keep bare anatomy, white underparts and the inherited base pigment.
        // Dark guard hairs develop first on the back and outer flanks.
        if (seasonBand && !bare) {
          const fox = species==="北極狐";
          const deer = species==="梅花鹿";
          const y = pos[i+1];
          const guard = blend(fox ? .48 : .74, fox ? .95 : 1.22, y);
          const amount = (seasonBand/8) * (.16 + .84*guard);
          rgb[0] *= 1 - amount*(fox ? .81 : deer ? .57 : .42);
          rgb[1] *= 1 - amount*(fox ? .84 : deer ? .32 : .12);
          rgb[2] *= 1 + amount*(fox ? -.86 : deer ? .04 : .19);
        }
        if (grey && !bare) {
          if (sea) sea.apply(u,v,rgb);
          else if (scutes) elderScutes(species,pos[i],pos[i+1],pos[i+2],u,v,rgb);
          else if (crown) elderCrown(species,pos[i],pos[i+1],pos[i+2],u,v,rgb);
          else if (isPterosaur(species)) {
            if (u < .5) nape(species,pos[i],pos[i+1],pos[i+2],rgb);
          } else silver(species,pos[i],pos[i+1],pos[i+2],rgb);
        }
        if (role && isSalmonid(species))
          spawning(species, pos[i], pos[i + 1], rgb, role);
        const dest = (i / 3) * 4;
        if(wide){
          for(let k=0;k<3;k++)rgba[dest+k]=rgb[k];
          rgba[dest+3]=channels===4 ? color[j+3] : 1;
          continue;
        }
        for (let k = 0; k < 3; k++)
          rgba[dest + k] = Math.round(65535 * Math.min(1, Math.max(0, rgb[k])));
        rgba[dest + 3] =
          channels === 4 ? Math.round(color[j + 3] * 65535) : 65535;
      }
      next = paintedSurface(base, key, rgba);
      cache.set(key, next);
    }
    if (next !== previous) next.applyToMesh(mesh);
    if (previous !== base && !previous.meshes.length) previous.dispose();
    state = key;
  };
}
