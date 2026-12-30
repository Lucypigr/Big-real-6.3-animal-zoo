import { primateModels } from "./primates.ts";
import { dromaeosaurModels } from "./dromaeosaurs.ts";
import { hadrosaurModels } from "./hadrosaurs.ts";
import { ankylosaurModels } from "./ankylosaurs.ts";
import { stegosaurModels } from "./stegosaurs.ts";
import { ceratopsianModels } from "./ceratopsians.ts";
import { terrapinModels } from "./terrapins.ts";
import { pterosaurModels } from "./pterosaurs.ts";
import { cetaceanModels } from "./cetaceans.ts";
import { scullingModels } from "./mosasaurs.ts";
import { paddleModels } from "./plesiosaurs.ts";
import { pelagicModels } from "./ichthyosaurs.ts";
import { skateModels } from "./skates.ts";
import { catsharkModels } from "./catsharks.ts";
import { sauropodModels } from "./sauropods.ts";
import { elephantModels } from "./elephants.ts";
import { bearModels } from "./bears.ts";
import { felineModels } from "./felids.ts";
import { vulpines } from "./foxes.ts";
import { reconstructions } from "./permian.ts";
import { percidModels } from "./school.ts";
import { bovidModels } from "./bovids.ts";
import { equidModels, cervidModels } from "./equids.ts";
import cyprinids from "./cyprinids.json" with { type: "json" };
import salmonids from "./salmonids.json" with { type: "json" };
import raptors from "./raptors.json" with { type: "json" };
import crocodilians from "./crocodilians.json" with { type: "json" };
export function crocodilian(s:string){return s==="灣鱷" || Object.hasOwn(crocodilians,s);}
const singletons = {
  錦鯉: {
    asset: "koi",
    stride: 0.69,
    cost: 180,
    domain: "水生",
    length: 0.79,
    speed: 0.235,
  },
  異齒龍: {
    asset: "sail",
    stride: 0.58,
    cost: 760,
    domain: "陸地",
    length: 4,
    speed: 0.37,
  },
  灣鱷: {
    asset: "river",
    stride: 0.5,
    cost: 500,
    domain: "兩棲",
    length: 4,
    speed: 0.28,
  },
};

// The order also determines the order of the adoption menu in existing parks.
const { 盧佩龍, ...necked } = reconstructions;
const masters = {
  aviary: [raptors, "飛行", 55, "Avian"],
  school: [salmonids, "水生", 20, "SwimmerAction"],
  percid: [percidModels, "水生", 27, "SwimmerAction"],
  koi: [{ 錦鯉: singletons.錦鯉, ...cyprinids }, "水生", 20, "SwimmerAction"],
  fox: [vulpines, "陸地", 53, "Brush"],
  equid: [equidModels, "陸地", 56, "Steppe"],
  permian: [necked, "陸地", 19, "SpineAction"],
  sail: [{ 異齒龍: singletons.異齒龍, 盧佩龍 }, "陸地", 18, "SpineAction"],
  river: [{ 灣鱷: singletons.灣鱷, ...crocodilians }, "兩棲", 18, "SpineAction"],
  catshark: [catsharkModels, "水生", 27, "BenthicAction"],
  cervid: [cervidModels, "陸地", 66, "Cervid"],
  ichthyosaur: [pelagicModels,"水生",19,"PelagicAction"],
  pterosaur: [pterosaurModels, "飛行", 49, "PatagiumAction"],
  terrapin: [terrapinModels, "兩棲", 29, "CarapaceAction"],
  ceratopsian: [ceratopsianModels, "陸地", 27, "CrownAction"],
  dromaeosaur: [dromaeosaurModels, "陸地", 34, "PlumeAction"],
  plesiosaur: [paddleModels, "水生", 25, "HydrofoilAction"],
  mosasaur: [scullingModels, "水生", 27, "ScullingAction"],
  cetacean: [cetaceanModels, "水生", 21, "FlukingAction"],
  stegosaur: [stegosaurModels, "陸地", 31, "ArmorAction"],
  skate: [skateModels, "水生", 43, "RajiformAction"],
  felid: [felineModels, "陸地", 59, "Stalk"],
  bovid: [bovidModels, "陸地", 76, "Bovid"],
  ankylosaur: [ankylosaurModels, "陸地", 34, "ClubAction"],
  bear: [bearModels, "陸地", 51, "Plantigrade"],
  hadrosaur: [hadrosaurModels, "陸地", 38, "BillAction"],
  primate: [primateModels,"陸地",58,"Scansorial"],
  sauropod: [sauropodModels,"陸地",55,"Browse"],
  elephant: [elephantModels,"陸地",50,"Proboscis"],
} as const;
type Family = keyof typeof masters;
type Stock = (typeof masters)[Family][0];
type Combined<T> = (T extends unknown ? (v: T) => void : never) extends (
  v: infer I,
) => void
  ? I
  : never;
export const catalog = Object.create(null) as Combined<Stock>;
export type Species = keyof typeof catalog;
export const crocodileScale = (s: Species) => crocodilian(s) ? catalog[s].length / 4 : 1;
export const rigContracts = new Map<
  string,
  {
    species: Species;
    family: Family;
    domain: string;
    bones: number;
    clips: string[];
  }
>();
for (const family of Object.keys(masters) as Family[]) {
  const [members, domain, bones, clip] = masters[family];
  for (const [name, model] of Object.entries(members)) {
    const { asset } = model;
    if (
      Object.hasOwn(catalog, name) ||
      rigContracts.has(asset) ||
      !/^[a-z][a-z0-9-]*$/.test(asset) ||
      /-(mid|far)$/.test(asset) ||
      model.domain !== domain
    )
      throw Error("物種或資產登錄衝突 " + name + " " + asset);
    Object.assign(catalog, { [name]: model });
    rigContracts.set(asset, {
      species: name as Species,
      family,
      domain,
      bones,
      clips: family === "aviary" ? [clip, asset] : [clip],
    });
  }
}
export function rigContract(file: string) {
  const key = file.replace(/-(mid|far)$/, "");
  const contract = rigContracts.get(key);
  if (!contract) throw Error("未登錄的動物模型 " + file);
  return contract;
}
export function verifyClips(file: string, names: string[]) {
  const expected = rigContract(file).clips;
  if (
    names.length !== expected.length ||
    expected.some((name, i) => names[i] !== name)
  )
    throw Error(
      "動作映射錯誤 " +
        file +
        " " +
        names.join(",") +
        " / " +
        expected.join(","),
    );
}
