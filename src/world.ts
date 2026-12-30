import {nativeOak,naturalTree} from "./woodland.ts";
import { recognitionTicks } from "./encounters.ts";
import { isCetacean } from "./cetaceans.ts";
import {serveLocal} from "./mealRun.ts";
import {appetiteFactor, serveMeal} from "./nutrition.ts";
import {canReturn,courierTick} from "./courier.ts";
import {autoRelay,carried,lockedStore,relayTick} from "./relay.ts";
import { holdTicks, nurse } from "./nursing.ts";
import { room, type Limits } from "./population.ts";
import {groundAnimal,shadeAt,shadeRelief,shadeStep,sunnyHeat} from "./shade.ts";
import {fanRate,heatLevel} from "./earCooling.ts";
import { escortExit } from "./transfer.ts";
import { swimStep } from "./shoaling.ts";
import {hatchExit} from "./hatch.ts";
import {crewRoute} from "./staffRoad.ts";
import {guardSluice} from "./sluice.ts";
import {effort} from "./flight.ts";
import { type Trends, rollTrends, evaluate, quote } from "./trends.ts";
import {depotTick,deliveryPrice,type Depot} from "./depot.ts";
import { type Incidents, investigateTick } from "./incidents.ts";
import {herdStudyTick} from "./herdStudy.ts";
import {herds,regroup,eligible} from "./herd.ts";
import { fixedCosts } from "./register.ts";
import { roomTick, type Inns } from "./inn.ts";
import {threshold,type Shelters} from "./shelter.ts";
import {boatTick,type Boat} from "./boat.ts";
import {balloonTick,type Balloon} from "./balloon.ts";
import { creditFieldTask, clock, onShift, closing, shiftStatus, type Schedule } from "./shifts.ts";
import {bridgeAnchor,type Span} from "./bridge.ts";
import {friends,inclination,type Society} from "./bonds.ts";
import {hear,sound,retreat,type QuietPlan} from "./crowdNoise.ts";
import { assigned,type Workzones } from "./workzones.ts";
import { quietRemaining, supplementMeal, lifeTick, type Lifetime } from "./lifetime.ts";
import { crewExit } from "./staffRoad.ts";
import { practice, studying, unloadTicks, type Skills } from "./staffSkill.ts";
import { cartPrice, cartSpeed, deferCart, planCart, type Cart } from "./circuit.ts";
import { departure, fundingTick, type Funding } from "./funding.ts";
import { courseBonus, enroll, graduate, reconcile } from "./course.ts";
import { climateLoad, appetite } from "./traits.ts";
import { isDromaeosaur } from "./dromaeosaurs.ts";
import { dispatchVendor } from "./vendorRoute.ts";
import { vendorTick } from "./vendor.ts";
import { guideTick, guided, lockGuide, liveGuide, type GuideService } from "./docent.ts";
import { drainTick, type Drainage } from "./drainage.ts";
import { discard, cleaningLock, cleaningTick, type Cleaning } from "./cleaning.ts";
import {checkout, payroll, shopRoute, openShop, closeShop, type Gift, type Retail} from "./gift.ts";
import { invitation,campaignExit,type Campaign } from "./marketing.ts";
import { inSession, type OpenDay } from "./openDay.ts";
import { isHadrosaur } from "./hadrosaurs.ts";
import { isAnkylosaur } from "./ankylosaurs.ts";
import { isStegosaur } from "./stegosaurs.ts";
import { isBeakedGrazer, scrub } from "./ceratopsians.ts";
import { inUse as repairInUse, removeStation, personnelTick, usedFacility, closedForRepair, type Personnel } from "./personnel.ts";
import {canopyCell, advanceClimb, seekFrame, type Climb} from "./climb.ts";
import { baskIssue, choosePlay, finishPlay } from "./enrichment.ts";
import {
  shares,
  react,
  participants,
  mixingTick,
  type Mixing,
} from "./mixing.ts";
import { isTerrapin } from "./terrapins.ts";
import { grantTick } from "./alliance.ts";
import { cableBooked, cableTick, type Cable } from "./cable.ts";
import { isAirBreather, pelagic, surfaceTicks } from "./ichthyosaurs.ts";
import {
  outing,
  arriving,
  finalStop,
  restTick,
  together,
  refreshment,
  needs,
  type Outing,
} from "./outing.ts";
import { bill, cutsCounter, rear, salvage, type House } from "./workshop.ts";
import {
  manualVet,
  reserveVet,
  visitBank, vetHolds,
  vetTick,
  vetWay,
  type Vet,
} from "./vet.ts";
import { disasterTick, extreme, submerged, type Hazards } from "./hazards.ts";
import { climateTick, type Climate } from "./climate.ts";
import {
  safetyLock,
  reserveRescue,
  watchTick,
  rescueTick,
  type Watch,
} from "./safety.ts";
import { shuttleTick, type Transport } from "./transport.ts";
import {
  supplied,
  utilitiesTick,
  invalidateGrid,
  type Utilities,
} from "./utilities.ts";
import { active, judge, type Expedition } from "./expedition.ts";
import { isSkate } from "./skates.ts";
import { isBenthos } from "./catsharks.ts";
import { applied, studyTick, type Research } from "./research.ts";
import { covered, fieldTick, lesson, type Institute } from "./institute.ts";
import {
  allocate,
  collectDue,
  recordTea,
  rollLedger,
  type Finance,
} from "./finance.ts";
import { isDenMammal } from "./foxes.ts";
import { isPermian } from "./permian.ts";
import { isPercid } from "./school.ts";
import {underBridge} from "./treetop.ts";
import { buildCanopy } from "./canopy.ts";
import { isPrimate } from "./primates.ts";
import { isSauropod } from "./sauropods.ts";
import { isElephant } from "./elephants.ts";
import { isGrazer, pasture } from "./equids.ts";
import { showerTicks, rainCost, rainTick, seekCover } from "./rain.ts";
import {
  startVisit,
  completeVisit,
  type Visit,
  type Review,
} from "./reviews.ts";
import {
  leaveShare,
  expireShares,
  takePortion,
  type Share,
} from "./sharing.ts";
import { channel, channelPlan } from "./channel.ts";
import {
  observe,
  recordView,
  subject,
  type Observation,
} from "./observation.ts";
import { teaLoad, teaRoute, teaCharge, countTea, type TeaPrice, type TeaMix, type TeaAudit } from "./tea.ts";
import { provisionTrip, waitForLane } from "./forage.ts";
import {
  energyCost,
  tendsYoung,
  attendance,
  waitForFamily,
  greet,
  caregiver,
  hatch,
  type Sex,
  type Brood,
  type Pedigree,
} from "./family.ts";
import { construction, logEvent, type EventEntry } from "./journal.ts";
import { crowdStep, type Walk } from "./crowd.ts";
import {
  inUse,
  held,
  runway,
  passageFor,
  pace,
  type Passage,
} from "./flight.ts";
import { seniorRounds } from "./rounds.ts";
import { milestone, nursery, youth } from "./growth.ts";
import {
  encounters,
  restTicks,
  type Encounter,
  type Memory,
} from "./encounters.ts";
import { N, x, z, near, axis, shiftTile } from "./board.ts";
export {N,x,z,near,atEdge} from "./board.ts";
export const gate=7;
export const price = {
  草地: 0,
  步道: 20,
  棧橋: 95,
  繫留坪: 360,
  員工道: 30,
  圍欄: 45,
  工作門: 45,
  池塘: 80,
  食臺: 90,
  觀景臺: 150,
  茶屋: 280,
  禮品店: 320,
  驛站: 240,
  入口: 0,
  林木: 55,
};
export type Tile = keyof typeof price;
export const guestSpeed = 0.065;
export const serviceRules = {
  禮品店: { limit: 3, ticks: 26, fee: 15, requiresStock: true },
  驛站: { limit: 4, ticks: 30, fee: 0, requiresStock: true },
  觀景臺: { limit: 6, ticks: 36, fee: 0, requiresStock: false },
  茶屋: { limit: 6, ticks: 36, fee: 12, requiresStock: true },
};
const service = (tile: Tile) =>
  tile === "觀景臺" || tile === "茶屋" ? serviceRules[tile] : undefined;
import salmonids from "./salmonids.json" with { type: "json" };
import { catalog, crocodilian, type Species } from "./fauna.ts";
export { catalog, type Species };
const isSpecies = (s: string): s is Species => Object.hasOwn(catalog, s);
type Mobile = { id: number; p: number; path: number[]; t: number };
type Animal = Mobile & {
  climb?: Climb;
  landed?: number;
  tension?: number;
  passport?: import("./passport.ts").Passport;
  play?: import("./enrichment.ts").PlayMemory;
  species: keyof typeof catalog;
  passage?: Passage;
  rearedSince?: number;
  adultSince?: number;
  contraception?: true;
  sex?: Sex;
  brood?: Brood;
  parents?: Pedigree;
  arrivalFrom?: number;
  mealSource?: number;
  mealPortion?: number;
  contact?: Encounter;
  memory?: Memory;
  journal?: EventEntry[];
  restEnergy?: number;
  lastAir?: number;
  hunger: number;
  mealPlan?: number; // -1 ordered, positive = remaining ticks after consumption
  pantryMeal?: true;
  thirst: number;
  energy: number;
  health: number;
  farewellAt?: number;
  weatherInjury?: import("./hazards.ts").WeatherInjury;
  waterInjury?: { at: number; cell: number; loss: number };
  action: string;
  timer: number;
};
type Guest = Mobile & {
  refuge?:number;
  entryStep?:number;
  boatPass?:true;
  skyPass?:true;
  outing?: Outing;
  visit?: Visit;
  glimpse?: Observation;
  walk?: Walk;
  redirected?: true;
  interest?: Species;
  firstDeck?: number;
  seen?: Species;
  phase: number;
  goal: number;
  teaOffer?: {p:number;cap:number};
  budget: number;
  wait: number;
};
type Cell = {
  wingOf?:number; front?:number; rear?:number;
  clearedOak?: true;
  bush?: import("./shrubs.ts").Bush;
  surface?: import("./surface.ts").Surface;
  wood?: import("./woodland.ts").Wood;
  span?:Span;
  gift?: Gift;
  house?: House;
  rested?: number;
  amenityUses?:number;
  priorClinicUses?:number;
  naturalPond?: true;
  type: Tile;
  h: number;
  stock: number;
  share?: Share;
  queue: number[];
  service: number;
  sightings?: number;
  lastView?: Observation;
  lastPair?: Observation;
  teaPrice?:TeaPrice;
  teaMix?:TeaMix;
  cups?: number;
};
export const fares = [25, 35, 45, 55] as const;
export type Fare = (typeof fares)[number];
// A party has $70 total. The ticket decision varies between parties without
// advancing animal RNG, including when an entire price tier is refused.
export function priceCeiling(variety: number, arrival: number) {
  return Math.min(55, 25 + 4 * variety + ((arrival * 7) % 11));
}
export function displaySpecies(w: World) {
  const reachable = new Set<Species>();
  for (const [p, c] of w.land.entries())
    if (c.type === "觀景臺" && route(w, gate, false, (d) => d === p))
      for (const s of sightings(w, p)) reachable.add(s);
  return reachable;
}
function initialWorld() {
  const land: Cell[] = Array.from({ length: N * N }, (_, p) => ({
    type: (p === gate ? "入口" : "草地") as Tile,
    h: 0,
    stock: 0,
    queue: [] as number[],
    service: 0,
  }));
  return {
    version: 1,
    seed: 497,
    time: 0,
    next: 1,
    land,
    animals: [] as Animal[],
    guests: [] as Guest[],
    reviews: [] as Review[],
    cash: 6000,
    spent: 0,
    sales: 0,
    tickets: 0,
    pricing: { fee: 25 as Fare, declined: 0 },
    views: 0,
    staff: false,
    keeper: null as Keeper | null,
    open: false,
  };
}
export type World = ReturnType<typeof initialWorld> & {
  teaMix?:TeaMix;
  shelters?:Shelters;
  depot?: Depot;
  boat?:Boat;
  balloon?:Balloon;
  amenities?:import("./amenities.ts").Amenities;
  society?: Society;
  nursing?: true;
  limits?: Limits;
  quiet?: QuietPlan;
  life?: Lifetime;
  personnel?: Personnel;
  workzones?: Workzones;
  skills?: Skills;
  shifts?: Schedule;
  retail?: Retail;
  inns?: Inns;
  funding?: Funding;
  cleaning?: Cleaning;
  docent?: GuideService;
  drainage?: Drainage;
  treetop?: import("./treetop.ts").Treetop;
  canopy?: import("./canopy.ts").Canopy;
  enrichment?: Record<number, import("./enrichment.ts").PlaySite>;
  mixing?: Mixing;
  district?: import("./federation.ts").District;
  peers?: World[];
  cable?: Cable;
  transport?: Transport;
  salvage?: number;
  expedition?: Expedition;
  institute?: Institute;
  research?: Research;
  training?: import("./tutorial.ts").Training;
  openDay?: OpenDay;
  campaign?: Campaign;
  parties?: true;
  hazards?: Hazards;
  climate?: Climate;
  rainUntil?: number;
  vet?: Vet;
  watch?: Watch;
  incidents?: Incidents;
  trends?: Trends;
  utilities?: Utilities;
  finance?: Finance;
};
export function fresh(): World {
  return initialWorld();
}
export const publicWay = (t: Tile) =>
  ["入口", "步道", "棧橋", "禮品店", "茶屋", "觀景臺", "驛站"].includes(t);
const habitat = (t: Tile) => ["草地", "池塘", "食臺"].includes(t);
// Each 5 x 5 region owns its outgoing arcs. A height or building change
// can affect only the edited cell and the neighbouring regions touching it.
const regions = new WeakMap<World, Map<number, Map<number, number[]>>>();
const zone = (p: number) => Math.floor(x(p) / 5) + 9 * Math.floor(z(p) / 5);
export function links(w: World, p: number) {
  let chunks = regions.get(w);
  if (!chunks) {
    chunks = new Map();
    regions.set(w, chunks);
  }
  const key = zone(p);
  let graph = chunks.get(key);
  if (!graph) {
    graph = new Map();
    chunks.set(key, graph);
  }
  const cached = graph.get(p);
  if (cached) return cached;
  const edges = near(p, w).filter((n) => {
    const a=w.land[p],b=w.land[n];
    if(a.wingOf!==undefined||b.wingOf!==undefined||(a.front!==undefined&&a.front!==n)||(b.front!==undefined&&b.front!==p))return false;
    return Math.abs(b.h-a.h)<=1 && (!a.span||a.span.axis===axis(p,n)) && (!b.span||b.span.axis===axis(p,n));
  });
  graph.set(p, edges);
  return edges;
}
export function invalidate(w: World, p: number) {
  const graph = regions.get(w);
  if (graph) for (const d of [p, ...near(p, w)]) graph.delete(zone(d));
}
export function route(
  w: World,
  p: number,
  animal: boolean,
  match: (d: number) => boolean,
  allowed: (type: Tile, p: number) => boolean = habitat,
) {
  const q = [p],
    prev = new Map([[p, -1]]);
  for (const d of q) {
    if (match(d)) {
      const path = [];
      for (let i = d; i !== p; i = prev.get(i)!) path.push(i);
      return path.reverse();
    }
    for (const n of links(w, d))
      if (!prev.has(n) && (animal ? allowed : publicWay)(w.land[n].type, n)) {
        prev.set(n, d);
        q.push(n);
      }
  }
  return null;
}
function pay(w: World, sum: number) {
  w.cash -= sum;
  w.spent += sum;
}
export type Tool = Tile | "升高" | "降低" | "補料" | Species | "拆除" | "治療";
export function toolCost(tool: Tool) {
  return isSpecies(tool)
    ? catalog[tool].cost
    : tool === "補料"
      ? 35
      : tool === "治療"
        ? 75
        : tool in price
          ? price[tool as Tile]
          : 10;
}
export function introduce(
  w: World,
  p: number,
  tool: Species,
  juvenile: boolean,
) {
  const a: Animal = {
    id: w.next++,
    species: tool,
    ...(juvenile ? { rearedSince: w.time } : { adultSince: w.time }),
    ...(isAirBreather(tool) ? { lastAir: w.time } : {}),
    p,
    path: [],
    t: 0,
    hunger: 64,
    thirst: catalog[tool].domain === "水生" ? 0 : 55,
    health: 100,
    energy: 74,
    timer: 0,
    action: "適應",
  };
  if (w.land[p].naturalPond) {
    delete w.land[p].naturalPond;
    invalidateGrid(w);
  }
  w.animals.push(a);
  return a;
}
export function breaksIsolation(w: World) {
  if (new Set(w.animals.map(a => a.species)).size < 2) return false;
  const occupied = new Map(w.animals.map(a => [a.p, a.species]));
  return w.animals.some(a => route(w,a.p,true,
    d => occupied.has(d) && !shares(w,a.species,occupied.get(d)!)));
}
export function edit(
  w: World,
  p: number,
  tool: Tool,
  juvenile = false,
  preference?: Sex,
  bridge?: {span?:Span},
) {
  const c = w.land[p];
  if (!c || p === gate) return "請選入口以外的園地";
  if(w.vet?.clinic?.pharmacy?.site===p)return "請先至診療站拆除備藥庫";
  if(w.boat?.line?.pavilion===p)return "請先至觀光船拆除候船廊";
  if(c.wingOf!==undefined&&w.shelters?.sites[c.wingOf]?.lot===p)return "請先至分區避難拆除避難處";
  if(c.wingOf!==undefined)return w.land[c.wingOf].type==="步道"?"請先至遊園接駁拆除候車亭":"這是建築後場，請選正門拆除";
  if(tool==="拆除"&&near(p,w).some(q=>w.land[q].front===p))return "請保留建築入口步道";
  if(tool==="拆除" && w.depot?.pantry && Object.values(w.depot.pantry).some(b=>b.sites?.[p]))return "請先在加強餐食材收回臺上庫存";
  if(tool==="拆除" && w.depot?.branches?.[p]) return "請先在站間調撥撤除分倉";
  const courier=w.depot?.courier;
  if(courier && tool!=="治療" && (courier.job===p || courier.p===p || (courier.t && courier.path[0]===p)))return "外援車配送中，請先等候或召回";
  if(lockedStore(w,p) && tool!=="治療") return "站間調撥中，請先完成或退貨";
  if(w.watch?.sluice && guardSluice(w,p,tool))return "水閘保留區，請先至安全中心拆除水閘";
  if (w.shelters?.sites[p]) return "請先於安全中心移除避難處";
  if (w.boat?.line && (w.boat.line.stop===p || w.boat.line.path.includes(p)) && tool!=="治療") return "請先於觀光船停航拆除碼頭，保留整段航道";
  if (tool==="繫留坪" && w.balloon?.line?.site!==p) return "請至營運的繫留氣球選址";
  if(tool==="拆除"&&(w.balloon?.line?.site===p||w.balloon?.line?.stop===p))return "請先於營運停航並拆除繫留坪";
  if ((tool==="棧橋"&&!bridge?.span)||(tool==="拆除"&&!bridge&&(c.span || (c.type==="步道"&&bridgeAnchor(w,p)))))
    return "請至路線施工 → 跨水棧橋，重選兩岸整橋拆除";
  const escort=w.institute?.escort;
  if(escort && (escort.p===p||escort.path.includes(p)))return "護送專員正在通行";
  const specialist=w.vet?.clinic?.hatch?.staff;
  if(specialist && tool!=="治療" && tool!=="補料" && (specialist.p===p||specialist.path.includes(p)))return "復育專員正在通行";
  const vendor=w.amenities?.vendor?.staff;
  if(vendor && tool!=="治療" && tool!=="補料" && (vendor.p===p||vendor.path.includes(p))) return "果攤員正在通行";
  if (w.docent && tool !== "治療" && tool !== "補料" && lockGuide(w,p))
    return "導覽路線使用中，請等返程並移除排定的站點";
  if (w.personnel && tool !== "治療" && tool !== "補料" && repairInUse(w, p))
    return "維護員正在通行或檢修";
  if (w.watch && tool !== "治療" && tool !== "補料" && safetyLock(w, p))
    return "救援中或保全正在通行，請稍後再施工";
  if (
    w.vet &&
    tool !== "治療" &&
    tool !== "補料" &&
    (w.vet.staff.p === p || w.vet.staff.path.includes(p))
  )
    return "獸醫正在通行";
  if (w.treetop && tool!=="治療" && underBridge(w,p))return "請先拆除樹冠棧道";
  if (w.canopy?.sites[p] && tool !== "治療") return "請先在建造 → 棲地與富化 → 樹棲攀爬架拆卸設施";
  if (w.enrichment?.[p] && tool !== "治療")
    return "請先在建造 → 棲地與富化 → 棲地富化拆卸設施";
  const cost = toolCost(tool);
  if (w.cash < cost) return "資金不足";
  if (isSpecies(tool)) {
    const issue = room(w,tool);
    if(issue)return issue;
    if (w.keeper && (w.keeper.p === p || w.keeper.path[0] === p))
      return "補給員正在通行";
    if (!habitat(c.type) || w.animals.some((a) => inUse(a, p)))
      return "請選空曠棲地";
    if (catalog[tool].domain === "水生" && !swimmable(w, p, true))
      return "請擴建同高相連的池塘，至少留一格空水道";
    if (c.type === "池塘" && ["陸地", "飛行"].includes(catalog[tool].domain))
      return "陸生物種請放在岸上";
    const other = new Set(
      w.animals.filter((a) => !shares(w, a.species, tool)).map((a) => a.p),
    );
    if (other.size && route(w, p, true, (d) => other.has(d)))
      return "請用圍欄分隔不同物種";
    const a = introduce(w, p, tool, juvenile);
    if (preference) a.sex = preference;
  } else if (tool === "補料") {
    if (!["食臺", "茶屋", "驛站", "禮品店"].includes(c.type) || c.stock > 10)
      return "請點庫存不超過 10 的食臺、茶屋、禮品店或驛站";
    if (w.keeper) removeOrder(w.keeper, p);
    if (w.keeper?.job === p) recall(w.keeper);
    if (w.training && c.type === "食臺") w.training.feed = true;
    c.stock += 10;
    if (c.stock === 20) delete c.share;
  } else if (tool === "治療") {
    const a = w.animals.find((a) => a.p === p);
    if (!a || a.health >= 100) return "請選健康受損的動物";
    if(a.climb)return "請等動物落地後再治療";
    if (w.vet) manualVet(w, a);
    logEvent(a, w.time, "治療", a.health);
    if (w.life) delete w.life.critical[a.id];
    a.health = 100;
    delete a.weatherInjury;
    delete a.waterInjury;
  } else {
    if (
      (w.keeper &&
        (w.keeper.p === p || (w.keeper.t > 0 && w.keeper.path[0] === p))) ||
      w.animals.some((a) => inUse(a, p) || a.mealSource === p) ||
      w.guests.some((g) => g.p === p || g.path[0] === p || g.goal === p)
    )
      return "使用中，請稍後操作";
    if (w.vet?.clinic?.site===p) return "請先於園區診療站還原驛站";
    if (w.amenities?.sites[p]) return "請先於餐飲與衛生站還原驛站";
    if (w.inns?.sites[p]) return "請先於林間旅宿還原驛站";
    if (w.drainage?.inlets[p]) return "請先到雨水排水移除截水溝";
    if (w.drainage?.depth[p]) return "步道積水，請先排水或等待乾燥";
    if (w.cleaning) {
      const reason = cleaningLock(w,p);
      if (reason) return reason;
    }
    const lift = w.cable?.line;
    if (lift?.stops.includes(p)) return "纜車站使用中，請先拆線";
    if (
      lift &&
      w.guests.some((g) => g.path.includes(p) && cableBooked(lift, g.id))
    )
      return "請保留纜車乘客的步行備援路線";
    const line = w.transport?.line;
    if (
      line &&
      w.guests.some(
        (g) =>
          g.path.includes(p) &&
          (line.onboard.includes(g.id) ||
            line.queue.some((q) => q.some((r) => r.id === g.id))),
      )
    )
      return "接駁旅客仍需此路，請稍候或先停駛";
    if (line?.track.includes(p)) return "此處有接駁車道，請先拆線或改線";
    if (publicWay(tool as Tile) && cutsCounter(w, p))
      return "此處是模組建築的櫃台背面，請先旋轉建築";
    const old = structuredClone(c);
    if (tool === "升高" || tool === "降低") {
      if (c.type !== "草地" || Math.abs(c.h + (tool === "升高" ? 1 : -1)) > 3)
        return "僅可調整空地，限三階";
      c.h += tool === "升高" ? 1 : -1;
    } else {
      if (
        tool !== "拆除" &&
        c.type !== "草地" &&
        !(tool === "棧橋" && c.type === "池塘") &&
        !(tool === "工作門" && c.type === "圍欄")
      )
        return "請先拆除原設施";
      if (tool === "拆除" && c.type === "草地" && !naturalTree(w,p)) return "此處沒有設施";
      delete c.sightings;
      delete c.lastView;
      delete c.lastPair;
      delete c.cups;
      delete c.teaPrice;
      delete c.teaMix;
      delete c.rested;
      delete c.amenityUses;
      delete c.priorClinicUses;
      delete c.share;
      c.type = tool === "拆除" ? "草地" : tool;
      if (tool==="棧橋"&&bridge?.span) {
        c.span=bridge.span;
        c.h=bridge.span.bed==="池塘"?c.h:w.land[shiftTile(p,bridge.span.axis===1?-1:0,bridge.span.axis===N?-1:0)].h;
      } else if (tool==="拆除"&&old.span) {
        c.h=old.span.level;
        c.type=old.span.bed;
        delete c.span;
      }
      c.stock = ["食臺", "茶屋", "驛站", "禮品店"].includes(c.type) ? 10 : 0;
    }
    invalidate(w, p);
    if (
      old.type === "池塘" &&
      w.animals.some(
        (a) => catalog[a.species].domain === "水生" && !swimmable(w, a.p),
      )
    ) {
      Object.assign(c, old);
      invalidate(w, p);
      return "請為魚類保留相連水域";
    }
    if (habitat(c.type) && breaksIsolation(w)) {
      Object.assign(c, old);
      invalidate(w, p);
      return "請保留不同物種間的隔離";
    }
    if (
      w.guests.some(
        (g) => g.path.includes(p) && !route(w, g.p, false, (d) => d === g.goal),
      )
    ) {
      Object.assign(c, old);
      invalidate(w, p);
      return "請保留遊客通道";
    }
    if (
      !bridge && publicWay(old.type) &&
      w.land.some(
        (l, i) => publicWay(l.type) && !route(w, i, false, (d) => d === gate),
      )
    ) {
      Object.assign(c, old);
      invalidate(w, p);
      return "道路必須連通入口";
    }
    if(w.watch?.sluice && (publicWay(old.type)||old.type==="員工道")&&!crewRoute(w,gate,q=>q===w.watch!.sluice!.post)){
      Object.assign(c,old);invalidate(w,p);return "請保留水閘岸站通道";
    }
    if ((publicWay(old.type)||old.type==="員工道") && (!crewExit(w)||!hatchExit(w)||!escortExit(w))) {
      Object.assign(c, old);
      invalidate(w, p);
      return "請保留員工返程通道";
    }
    if (w.vet && !route(w, w.vet.staff.p, true, (d) => d === gate, vetWay)) {
      Object.assign(c, old);
      invalidate(w, p);
      return "請保留獸醫返程通道";
    }
    if(courier && !canReturn(w,courier)){
      Object.assign(c,old);invalidate(w,p);return "請保留外援車返程通道";
    }
    const k = w.keeper;
    if (k) {
      const relay=w.depot?.relay;
      if(relay && !relay.parcel && !deliveryPath(w,gate,relay.from)){
        Object.assign(c,old);invalidate(w,p);return "請保留調撥退貨通路";
      }
      const from = k.t > 0 ? k.path[0] : k.p;
      if (!route(w, from, true, (d) => d === gate, (t) => keeperWay(w,t))) {
        Object.assign(c, old);
        invalidate(w, p);
        return "請保留補給員返程通道";
      }
      k.path = k.t > 0 ? k.path.slice(0, 1) : [];
      if (k.job === p) recall(k);
      removeOrder(k, p);
    }
    if(courier) courier.path=courier.t?courier.path.slice(0,1):[];
    for (const a of [...w.animals, ...w.guests])
      if (a.path.includes(p))
        a.path = a.path.slice(0, "species" in a ? held(a) : 1);
    if (tool === "禮品店") openShop(w,p);
    if (w.quiet && !publicWay(c.type)) w.quiet.zones=w.quiet.zones.filter(q=>q!==p);
    if(tool==="拆除"&&old.front!==undefined){
      delete c.front;delete c.rear;
      if(old.rear!==undefined){delete w.land[old.rear].wingOf;invalidate(w,old.rear)}
      invalidate(w,p);
    }
    if (old.gift && tool === "拆除") closeShop(w,p);
    if (w.personnel && (tool === "拆除" || old.type === "圍欄")) removeStation(w, p);
    if (old.house && tool === "拆除") {
      salvage(w, bill(undefined, old.house).refund);
      delete c.house;
    }
    if ((old.type !== c.type || tool==="拆除") && nativeOak(p)) c.clearedOak = true;
    if (tool !== "林木" && tool !== "草地") construction(w, p);
  }
  if (w.land[p].type !== "林木") delete w.land[p].wood;
  if (w.land[p].type !== "林木" && w.land[p].type !== "草地") {
    delete w.land[p].surface;
    delete w.land[p].bush;
  }
  if (w.land[p].type !== "池塘") delete w.land[p].naturalPond;
  if (w.utilities) {
    invalidateGrid(w);
    if (w.land[p].type !== "池塘") delete w.utilities.waterLoss[p];
  }
  pay(w, cost);
  allocate(
    w,
    isSpecies(tool)
      ? "animals"
      : tool === "補料"
        ? "supplies"
        : tool === "治療"
          ? "care"
          : "construction",
    cost,
    p,
  );
  return "";
}
export function move(a: Mobile, speed: number) {
  if (!a.path.length) return false;
  a.t += speed;
  if (a.t >= 1) {
    a.p = a.path.shift()!;
    a.t = 0;
  }
  return true;
}
function random(w: World) {
  w.seed = (Math.imul(1664525, w.seed) + 1013904223) >>> 0;
  return w.seed / 4294967296;
}
export function pondAccess(w: World, p: number) {
  const cells = new Set<number>();
  const stations = new Set<number>();
  if (w.land[p].type === "池塘") {
    cells.add(p);
    for (const d of cells)
      for (const n of near(d, w)) {
        const t = w.land[n];
        if (t.h !== w.land[p].h) continue;
        if (t.type === "池塘") cells.add(n);
        if (t.type === "食臺" && t.stock > 0) stations.add(n);
      }
  }
  const count = w.animals.filter((a) => cells.has(a.p)).length;
  return { cells, stations, count };
}
// One free cell per connected pond is needed for feeding and yielding.
function swimmable(w: World, p: number, adding = false) {
  const { cells, count } = pondAccess(w, p);
  return cells.size > count + Number(adding);
}
export const keeperSpeed = 0.06;
const newKeeper = () => ({
  id: -1,
  p: gate,
  path: [] as number[],
  t: 0,
  job: null as number | null,
  requested: null as number | null,
  work: 0,
  delivered: 0,
  status: "入口待命",
});
// Keep the original single-order field as the head for version 1 parks.
export type Keeper = ReturnType<typeof newKeeper> & { backlog?: number[]; cart?: Cart };
export function orders(k: Keeper | null): number[] {
  return !k || k.requested === null ? [] : [k.requested, ...(k.backlog ?? [])];
}
function removeOrder(k: Keeper, p: number) {
  if (k.requested === p) k.requested = k.backlog?.shift() ?? null;
  else if (k.backlog) k.backlog = k.backlog.filter((q) => q !== p);
  if (!k.backlog?.length) delete k.backlog;
}
export function cancelSupply(w: World, p: number) {
  const k = w.keeper;
  if (!k) return false;
  if (k.job === p) recall(k);
  else if (orders(k).includes(p)) removeOrder(k, p);
  else return false;
  deferCart(w,p);
  return true;
}
export function scheduled(w: World, p: number) {
  return w.keeper?.job === p || orders(w.keeper).includes(p);
}

export const serviceWay = (type: Tile) =>
  ["入口", "步道", "棧橋", "員工道", "工作門", "草地"].includes(type);
export const keeperWay = (w:World,t:Tile) =>
  serviceWay(t) || (!!w.keeper?.cart && t === "觀景臺");
export const keeperPace = (k:Keeper) => (k.cart?.trips || k.cart?.local) ? cartSpeed : keeperSpeed;
export function setCircuit(w:World,on:boolean) {
  if(w.depot?.relay)return "請先完成站間調撥";
  const k=w.keeper;
  if (!k || !w.staff) return "請先聘請補給員";
  if (on) {
    if(k.cart) return k.cart.returning ? "請等退車完成" : "已啟用巡迴補給";
    if(w.cash<cartPrice)return "租用巡迴車資金不足";
    // An order in progress stays first in line. No cargo appears in the field.
    if(k.job!==null){
      const pending=orders(k);
      k.requested=k.job;
      if(pending.length) k.backlog=pending;
    }
    recall(k);
    pay(w,cartPrice);
    allocate(w,"construction",cartPrice);
    k.cart={load:0,trips:0,drops:0};
    k.status=k.p===gate&&!k.t?"巡迴待命":"返回入口領車";
  } else {
    if(!k.cart || k.cart.returning)return "未在巡迴中";
    recall(k);
    k.cart.returning=true;
    k.status="返回入口退車";
    if(k.p===gate&&!k.t){delete k.cart;k.status="入口待命";}
  }
  return "";
}
export function hire(w: World, on: boolean) {
  if(!on && w.depot?.relay)return;
  w.staff = on;
  if (on) w.keeper ??= newKeeper();
  else if (w.keeper) {
    if(w.keeper.cart)w.keeper.cart.returning=true;
    w.keeper.requested = null;
    delete w.keeper.backlog;
    recall(w.keeper);
  }
}
function recall(k: Keeper) {
  k.job = null;
  k.work = 0;
  k.path = k.t > 0 ? k.path.slice(0, 1) : [];
  k.status = "返回入口";
}
export function supply(w: World, p: number) {
  if(lockedStore(w,p))return "此站調撥中";
  const k = w.keeper;
  if (!w.staff || !k) return "請先聘請補給員";
  const c = w.land[p];
  if (!c || !["茶屋", "食臺", "驛站", "禮品店"].includes(c.type))
    return "請選食臺、茶屋、禮品店或驛站";
  if (c.stock > 10) return "庫存超過 10，暫不需補給";
  if (scheduled(w, p)) return "此處已排程";
  if (w.cash < deliveryPrice(w)) return "補貨需 $"+deliveryPrice(w);
  if (!deliveryPath(w, gate, p)) return "無法接近，請檢查工作門、道路與高低差";
  if (k.requested === null) k.requested = p;
  else (k.backlog ??= []).push(p);
  return "";
}
// Group selectable stations by need, then use a stable map order.
export function supplySites(w: World) {
  return w.land
    .flatMap((c, p) => (["食臺", "茶屋", "驛站", "禮品店"].includes(c.type) ? [p] : []))
    .sort((a, b) => w.land[a].stock - w.land[b].stock || a - b);
}
export function supplyAll(w: World) {
  const added: number[] = [],
    blocked: number[] = [];
  for (const p of supplySites(w)) {
    if (w.land[p].stock > 10 || scheduled(w, p)) continue;
    if (supply(w, p)) blocked.push(p);
    else added.push(p);
  }
  return { added, blocked };
}
// The apron is outside the rear wing. Never add a walking link through the shop.
export function apron(w: World, p: number) {
  const c=w.land[p], r=c.rear;
  if (r===undefined || c.front===undefined || !["茶屋","禮品店","驛站"].includes(c.type)) return;
  const d=shiftTile(r,x(r)-x(p),z(r)-z(p));
  if (w.land[d]) return d;
}
export function loadingBay(w: World, p: number) {
  const d=apron(w,p);
  if (d!==undefined && w.land[d].type==="員工道" && Math.abs(w.land[d].h-w.land[p].h)<=1) return d;
}
export function receivingEdges(w: World, p: number, house = w.land[p].house) {
  const linked = links(w, p);
  if(w.land[p].front!==undefined){
    // A separate staff walkway can receive deliveries without creating a public shortcut.
    const side=near(p,w).filter(n=>(w.land[n].type==="員工道"||house?.後牆==="敞開"&&n===rear(p,house.turn)&&w.land[n].type==="草地"&&w.land[n].wingOf===undefined)&&Math.abs(w.land[n].h-w.land[p].h)<=1);
    const bay=loadingBay(w,p);
    if (bay!==undefined) side.unshift(bay);
    return [...side,...linked];
  }
  if (!house || house.後牆 === "敞開") return linked;
  return linked.filter((n) => n !== rear(p, house.turn));
}
export function deliveryPath(
  w: World,
  from: number,
  p: number,
  blocked?: Map<number, number>,
  allowed: (t: Tile) => boolean = t => keeperWay(w,t),
) {
  const pass=(t:Tile,d:number)=>allowed(t) && !blocked?.has(d);
  const bay=loadingBay(w,p);
  if (bay!==undefined && (bay===from || !blocked?.has(bay))) {
    const path=route(w,from,true,d=>d===bay,pass);
    if (path) return path;
  }
  const ends=receivingEdges(w,p);
  return route(w,from,true,d=>ends.includes(d),pass);
}
// A route can pass the customer entrance before reaching the loading bay.
// Finish unloading at a previously valid edge when resuming a save.
export function atReceiving(w: World, from: number, p: number, work:number,
  blocked: Map<number,number>, allowed?: (t:Tile)=>boolean) {
  if (!receivingEdges(w,p).includes(from)) return false;
  const bay=loadingBay(w,p);
  return work>0 || bay===undefined || from===bay || deliveryPath(w,from,p,blocked,allowed)?.length===0;
}
export function keeperText(w: World) {
  const k = w.keeper;
  if (!k) return "尚未聘請補給員";
  const station = (p: number) =>
    w.land[p].type + " (" + (x(p) + 1) + "," + (z(p) + 1) + ")";
  return (
    (k.cart?.local ? "推車調撥 · "+carried(w.depot?.relay)+" 份 · " : k.cart ? "巡迴 · 餘 "+k.cart.load+" 箱 · " : "") + k.status +
    (k.job === null ? "" : " · " + station(k.job)) +
    " · 已送 " +
    k.delivered +
    (k.cart ? " 站" : " 趟") +
    (k.requested === null
      ? ""
      : " · 待送 " + orders(k).length + " 站 · 首筆 " + station(k.requested))
  );
}
function serviceTick(w: World, occupied: Map<number, number>) {
  if (!w.staff && !w.keeper) return;
  const k: Keeper = (w.keeper ??= newKeeper());
  if (!w.staff && k.job !== null) recall(k);
  if (k.t > 0) {
    move(k, keeperPace(k));
    return;
  }
  if (
    k.job !== null &&
    (!["茶屋", "食臺", "驛站", "禮品店"].includes(w.land[k.job].type) ||
      w.land[k.job].stock > 10)
  )
    recall(k);
  const returningMeal=w.depot?.relay?.parcel && w.depot.relay.phase==="退回";
  if(w.depot?.relay){
    if(!returningMeal){relayTick(w,occupied);return;}
    // Keep the load unavailable until the keeper physically reaches the gate.
    if(k.p===gate){
      delete w.depot.relay;
      if(k.cart)delete k.cart.local;
      k.status="食材已回倉";
      return;
    }
  }
  if(k.cart?.local && k.p===gate) delete k.cart.local;
  if (k.cart?.returning && k.p===gate){delete k.cart;k.status="入口待命";}
  if(w.depot?.active && w.staff && k.job===null && k.p===gate){
    if(k.cart)k.cart.load=0;
    if(w.depot.mutualAid && w.time%10===0 && (!w.depot.stock || w.cash<deliveryPrice(w)) &&
      autoRelay(w,occupied)) return;
    if(!w.depot.stock){
      k.status=w.depot.order?"入口倉等候到貨":"入口倉缺貨，請訂貨";
      return;
    }
  }
  if (w.staff && !onShift(w,"補給員")) { k.status=shiftStatus(w,"補給員"); return; }
  if (w.skills?.補給員?.remaining && studying(w,"補給員")) return;
  if (!returningMeal && k.cart && w.staff && !closing(w,"補給員") && k.job===null && !k.cart.returning && (!k.path.length || k.p===gate)) {
    for(const p of orders(k)) if(w.land[p].stock>10)removeOrder(k,p);
    if(k.p===gate&&(k.requested===null||k.status==="等待動物讓路")&&w.time%10!==0)return;
    const dest=planCart(w,k,occupied);
    if(dest!==undefined){
      k.job=dest;
      k.path=[];
      removeOrder(k,dest);
    }else if(k.p===gate)return;
  }
  if (!k.cart && k.job === null && k.p === gate) {
    k.path = [];
    if (!w.staff) {
      w.keeper = null;
      return;
    }
    for (const p of orders(k)) if (w.land[p].stock > 10) removeOrder(k, p);
    if (k.requested === null && w.time % 10 !== 0) return;
    // Skip blocked stops without discarding them. Check only as far as the
    // first reachable order rather than routing the entire backlog every trip.
    const next = orders(k).find((p) => deliveryPath(w, gate, p));
    const jobs =
      next !== undefined
        ? [next]
        : w.land.flatMap((c, p) =>
            ["茶屋", "食臺", "驛站", "禮品店"].includes(c.type) &&
            assigned(w,"補給員",p) &&
            (c.stock <= 2 ||
              // Forecast only while open. Keep one delivery fee in reserve for care.
              (c.type === "茶屋" &&
                w.open &&
                c.stock <= 10 &&
                w.cash >= 70 &&
                teaLoad(w, p).spare <= 2))
              ? [p]
              : [],
          );
    k.status = "入口待命";
    if (!jobs.length && k.requested === null) return;
    if (w.cash < deliveryPrice(w)) {
      k.status = "待款 $"+deliveryPrice(w);
      return;
    }
    // One pack per trip. A manual order wins, then empty stations, diet
    // needs, remaining stock and route length. Never reserve twice.
    const candidates = jobs.flatMap((p) => {
      const distance = next === p ? 0 : deliveryPath(w, gate, p)?.length;
      return distance === undefined ? [] : [{ p, distance }];
    });
    const priority = (p: number) =>
      (w.land[p].stock === 0 ? -20 : 0) +
      (w.land[p].type === "食臺" ? -5 : 0) +
      w.land[p].stock;
    candidates.sort(
      (a, b) =>
        priority(a.p) - priority(b.p) || a.distance - b.distance || a.p - b.p,
    );
    if (!candidates.length) {
      k.status = "無路可達，請設工作門或修整高差";
      return;
    }
    k.job = candidates[0].p;
    removeOrder(k, k.job);
  }
  if (k.job !== null && atReceiving(w,k.p,k.job,k.work,occupied)) {
    k.path = [];
    if (w.cash < deliveryPrice(w)) {
      k.status = "待款 $"+deliveryPrice(w);
      return;
    }
    k.status = "卸貨中";
    if (++k.work >= unloadTicks(w)) {
      const price=deliveryPrice(w);
      if(w.depot?.active){
        w.depot.stock--;
        w.depot.used++;
        if(k.cart)k.cart.bulkDrops=(k.cart.bulkDrops??0)+1;
      }
      pay(w, price);
      allocate(w, "supplies", price, k.job);
      w.land[k.job].stock += 10;
      if (w.land[k.job].stock === 20) delete w.land[k.job].share;
      k.delivered++;
      creditFieldTask(w,"補給員");
      if (w.skills) practice(w,"補給員");
      if(k.cart){ k.cart.load--; k.cart.drops++; }
      recall(k);
      if(k.cart?.load)k.status="巡迴選站";
    }
    return;
  }
  if (!k.path.length || occupied.has(k.path[0])) {
    const path =
      k.job === null
        ? route(
            w,
            k.p,
            true,
            (d) => d === gate,
            (t, d) => keeperWay(w,t) && !occupied.has(d),
          )
        : deliveryPath(w, k.p, k.job, occupied);
    if (!path) {
      k.path = [];
      if (k.job !== null && !deliveryPath(w, k.p, k.job)) {
        recall(k);
        return;
      }
      // In a one-cell lane the animal may itself be waiting for our tile.
      // Yield one legal step outside its route, keeping the order intact.
      const oncoming = w.animals.find(
        (a) =>
          a.path[0] === k.p &&
          a.t === 0 &&
          (a.action === "覓食" || a.action === "找水"),
      );
      if (oncoming) {
        const side = links(w, k.p).find(
          (d) =>
            keeperWay(w,w.land[d].type) &&
            !occupied.has(d) &&
            !oncoming.path.includes(d),
        );
        if (side !== undefined) {
          k.path = [side];
          k.status = "側身讓路";
          move(k, keeperPace(k));
          return;
        }
      }
      if(k.cart && k.job!==null && w.time%30===0){
        const delayed=k.job;
        recall(k);
        if(k.requested===null)k.requested=delayed;
        else (k.backlog??=[]).push(delayed);
      }
      k.status = "等待動物讓路";
      return;
    }
    k.path = path;
  }
  k.status = k.job === null ? (k.cart?.returning ? "返回入口退車" : "返回入口") : "運送中";
  move(k, keeperPace(k));
}

// Both the inspector and live simulation must agree on reachable resources.
export function accessRules(w: World, a: Animal) {
  const fish = catalog[a.species].domain === "水生";
  const bird = catalog[a.species].domain === "飛行";
  const landOnly = bird || catalog[a.species].domain === "陸地";
  const allowed = (t: Tile, p: number) =>
    fish
      ? t === "池塘" && w.land[p].h === w.land[a.p].h
      : p !== w.watch?.sluice?.outside && habitat(t) && (!landOnly || t !== "池塘");
  const food = (p: number, empty = false) =>
    fish
      ? near(p, w).find(
          (n) =>
            w.land[n].h === w.land[p].h &&
            w.land[n].type === "食臺" &&
            (empty || w.land[n].stock > 0),
        )
      : w.land[p].type === "食臺" && (empty || w.land[p].stock > 0)
        ? p
        : undefined;
  // Only search the connected enclosure when a steep shore would actually
  // be selected. Preserve the last usable water source in existing parks.
  let hasLevel: boolean | undefined;
  const bank = (p: number, levelOnly = false): number | undefined => {
    if (!landOnly) return;
    let steep: number | undefined;
    for (const n of near(p, w)) {
      const tile = w.land[n];
      if (tile.type !== "池塘") continue;
      const delta = tile.h - w.land[p].h;
      if (!delta) return n;
      if (!levelOnly && !bird && !isDenMammal(a.species) && !isElephant(a.species) && !isPrimate(a.species) && !isSauropod(a.species) && Math.abs(delta) === 1)
        steep ??= n;
    }
    if (steep !== undefined && isPermian(a.species)) {
      hasLevel ??=
        route(w, a.p, true, (q) => bank(q, true) !== undefined, allowed) !==
        null;
      if (hasLevel) return;
    }
    return steep;
  };
  const drink = (p: number) =>
    landOnly ? bank(p) !== undefined : w.land[p].type === "池塘";
  return { bird, fish, allowed, food, drink, bank, landOnly };
}
function hungerRate(a: Animal, time: number, cold: number) {
  const young = youth(a, time);
  return (cold ? 0.09 + cold * climateLoad(a) : 0.09) *
    (1 + nursery[a.species].appetite * young) *
    (young ? 1 : appetite(a)) * (a.mealPlan ? appetiteFactor(a) : 1);
}

const eatingTicks = 35, drinkingTicks = 30;

// Compare actual connected routes, including the first stop's service time.
// This predicts exposure only. Occupancy and stock are checked again at arrival.
function waterFirst(
  w: World, a: Animal, meal: number[], rules: ReturnType<typeof accessRules>,
  thirstRate: number,
) {
  const { allowed, drink, food } = rules;
  const step = Math.ceil(10 / catalog[a.species].speed);
  const leg = (path: number[]) => path.length * step + 1;
  const toWater = route(w, meal.at(-1)!, true, drink, allowed);
  if (!toWater) return;
  const lateDrink = a.thirst + thirstRate * (leg(meal) + eatingTicks + leg(toWater));
  if (lateDrink <= 90) return;
  // A bank already on the chosen path avoids a return trip around obstacles.
  const bank = meal.findIndex((p, i) => i + 1 < meal.length && drink(p));
  const water = bank >= 0 && a.thirst + thirstRate * leg(meal.slice(0, bank + 1)) <= 90
    ? meal.slice(0, bank + 1)
    : route(w, a.p, true, drink, allowed);
  if (!water?.length) return;
  const toMeal = route(w, water.at(-1)!, true, p => food(p) !== undefined, allowed);
  if (!toMeal) return;
  const lateMeal = a.hunger + hungerRate(a, w.time, 0) *
    (leg(water) + drinkingTicks + leg(toMeal));
  if (Math.max(lateMeal, a.thirst + thirstRate * leg(water)) < lateDrink)
    return water;
}

export function upkeep(w: World) {
  const base = w.land.filter((l) => l.type !== "草地").length;
  return (
    base -
    (applied(w, "設施") ? Math.floor(base / 10) : 0) +
    (w.staff && !w.shifts?.補給員 ? 20 : 0)
  );
}
export function tick(w: World, teaAudit?: TeaAudit) {
  if (w.trends) rollTrends(w);
  if (w.finance) rollLedger(w);
  w.time++;
  if (w.life) lifeTick(w);
  if (active(w, "自然陣雨") && !w.rainUntil && w.time % 1800 === 0)
    w.rainUntil = w.time + showerTicks;
  rainTick(w);
  const sky = climateTick(w);
  if (w.hazards) disasterTick(w);
  if (w.drainage) drainTick(w);
  const danger = extreme(w);
  fieldTick(w);
  if (w.research?.current || w.research?.queue) studyTick(w);
  if (w.amenities?.vendor?.circuit && w.time % 5 === 0) dispatchVendor(w);
  if (w.watch) watchTick(w, w.shifts ? clock : undefined);
  else if (w.shifts) clock(w);
  if (w.depot) depotTick(w);
  if (w.incidents) investigateTick(w);
  if (w.personnel) personnelTick(w);
  if (w.retail) payroll(w);
  if (w.inns) roomTick(w);
  if (w.cleaning?.staff) cleaningTick(w);
  if (w.docent) guideTick(w);
  if(w.amenities?.vendor) vendorTick(w);
  if (w.quiet && w.time % 10 === 0) hear(w);
  let soundMap: Float64Array | undefined;
  const occupied = new Map<number, number>();
  for (const a of w.animals) {
    occupied.set(a.p, a.id);
    if(a.climb?.cross)occupied.set(a.climb.cross.to,a.id);
    if (a.passage)
      for (let i = 0; i < held(a); i++) occupied.set(a.path[i], a.id);
    else if (a.t > 0) occupied.set(a.path[0], a.id);
  }
  if (w.time % 100 === 0) {
    const total = upkeep(w);
    pay(w, total);
    if (w.finance) {
      const wages = w.staff && !w.shifts?.補給員 ? 20 : 0;
      allocate(w, "wages", wages);
      allocate(w, "maintenance", total - wages);
      fixedCosts(w,total-wages);
    }
  }
  if (w.watch?.incident) reserveRescue(w, occupied);
  serviceTick(w, occupied);
  // Staff can pass on separate lanes. Animals respect both reservations.
  if (w.vet) {
    vetTick(w, occupied);
    reserveVet(w, occupied);
  }
  if(w.depot?.courier)courierTick(w,occupied);
  if (w.keeper) {
    occupied.set(w.keeper.p, -1);
    if (w.keeper.t > 0) occupied.set(w.keeper.path[0], -1);
  }
  // A queue is shared by all cells of one connected pond for this tick.
  // Paths that avoid moving bodies are still evaluated per swimmer.
  let queues:
    | Map<
        number,
        {
          capacity: number;
          queue: Animal[];
          moves?: ReturnType<typeof channelPlan>;
          yieldStep?: { from: number; to: number };
        }
      >
    | undefined;
  const groups = new Map<Species, number>();
  const index = new Map<number, Animal>();
  for (const b of w.animals) {
    groups.set(b.species, (groups.get(b.species) ?? 0) + 1);
    index.set(b.id, b);
  }
  if (w.mixing) mixingTick(w);
  const encountersById = participants(w);
  expireShares(w, index);
  const visits = attendance(w, index);
  const nesting = new Set<number>();
  let herding:ReturnType<typeof herds>|undefined;
  let familiar: Map<number,Animal> | undefined;

  let seeking: Map<number, Animal> | undefined;
  for (const dam of w.animals) {
    if (!dam.brood) continue;
    nesting.add(dam.id);
    nesting.add(dam.brood.sire);
    if (dam.brood.laid === undefined) {
      const sire = w.animals.find((b) => b.id === dam.brood!.sire)!;
      seeking ??= new Map();
      seeking.set(sire.id, dam);
      seeking.set(dam.id, sire);
    }
  }
  // Advance all hunger clocks before comparing swimmers in one queue.
  for (const a of w.animals) {
    const stage = milestone(a, w.time);
    if (stage) logEvent(a, w.time, stage);
    if (stage === "老年" && w.vet?.rounds?.[a.id]?.autoComfort)
      seniorRounds(w, [a.id]);
    const cold = danger === "寒流" ? 0.11 : sky && sky.temp < 5 ? 0.02 : 0;
    a.hunger = Math.min(100, a.hunger + hungerRate(a, w.time, cold));
  }
  waitForFamily(w, visits, seeking);
  const wave = danger === "熱浪";
  const heat = heatLevel(sky?.temp ?? 0,wave);
  const shadeActive = w.climate?.shade && sunnyHeat(w,sky,wave);
  for (const a of w.animals) {
    const fish = catalog[a.species].domain === "水生";
    const seekShade = shadeActive && groundAnimal(a);
    const shade = seekShade ? shadeRelief(shadeAt(w,a.p)) : 0;
    const relief = heat && isElephant(a.species) ? fanRate(a,a.species,heat,w.time).relief : 0;
    const heatLoad = heat ? (wave ? 0.18 : 0.04) * climateLoad(a) * (1 - relief) : 0;
    a.thirst = fish
      ? 0
      : Math.min(
          100,
          a.thirst +
            (0.12 + heatLoad * (1 - shade)),
        );
    if (Math.max(a.hunger, a.thirst) > 90 && !active(w, "福利保護"))
      a.health = Math.max(0, a.health - 0.1);
    if (a.climb) {advanceClimb(w,a,occupied); continue;}
    if (w.watch?.incident && rescueTick(w, a)) continue;
    if (w.vet && vetHolds(w, a)) continue;
    if (a.timer && a.action === "岸邊曬背" && baskIssue(w,a.p)) {
      a.timer = 0;
      a.action = "巡遊";
    }
    if (a.timer > 0) {
      // Legacy saves can already be at 100. Distribute only the missing
      // stamina over the remaining ticks, including after a reload.
      if (a.action === "休息") {
        if (a.timer === 1 && a.restEnergy !== undefined)
          logEvent(a, w.time, "休息", a.restEnergy);
        a.energy += (100 - a.energy) / a.timer;
        if (a.timer === 1) delete a.restEnergy;
      }
      if (w.enrichment && a.timer === 1) finishPlay(w, a);
      a.timer--;
      if (a.timer === 4) leaveShare(w, a);
      if (!fish || a.action !== "進食" || a.timer > 0) continue;
    }
    delete a.mealSource;
    delete a.mealPortion;
    if (
      encountersById &&
      react(w, a, index, occupied, encountersById.get(a.id))
    )
      continue;
    const rules = accessRules(w, a);
    const { bird, allowed, food, drink } = rules;
    const crowded = !fish && groups.get(a.species)! >= 3;
    // Use a reachable water stop along a feeding trip before queuing or
    // exhausting the last stamina. Never interrupt a step or a flight.
    if (
      crowded &&
      a.t === 0 &&
      !a.passage &&
      a.action === "覓食" &&
      a.path.length &&
      a.thirst >= 60 &&
      a.hunger < 75 &&
      drink(a.p) &&
      (occupied.has(a.path[0]) || a.energy < 20)
    )
      a.path = [];
    if (
      crowded &&
      a.t === 0 &&
      !a.passage &&
      a.path.length &&
      (a.action === "社交" || a.action === "巡遊") &&
      (a.hunger >= 45 || a.thirst >= 40) &&
      route(
        w,
        a.p,
        true,
        (p) =>
          (a.hunger >= 45 && food(p) !== undefined) ||
          (a.thirst >= 40 && drink(p)),
        allowed,
      )
    )
      a.path = [];
    // A satiated animal must not start a social visit while occupying
    // the next step of a neighbour's food or water route.
    if (
      !fish &&
      !crowded &&
      !nesting.has(a.id) &&
      !visits.has(a.id) &&
      a.t === 0 &&
      !a.passage &&
      a.energy >= 20 &&
      (!a.path.length || a.action === "社交" || a.action === "巡遊") &&
      a.hunger < 45 &&
      a.thirst < 40
    ) {
      const waiting = near(a.path[0] ?? a.p, w)
        .map((p) => index.get(occupied.get(p) ?? -1))
        .find(
          (b) =>
            b &&
            ((b.action === "覓食" && b.hunger >= 60) ||
              (b.action === "找水" && (b.thirst >= 60 || b.energy < 20))) &&
            b.path[b.t > 0 ? 1 : 0] === (a.path[0] ?? a.p) &&
            (!a.path.length || b.path[b.t > 0 ? 2 : 1] === a.p),
        );
      // Leave ordinary departures alone on an open platform with
      // all three other exits clear. Never send a detour onto a tray.
      if (
        waiting &&
        !(
          !a.path.length &&
          w.land[a.p].type === "食臺" &&
          links(w, a.p).filter(
            (p) =>
              allowed(w.land[p].type, p) &&
              !occupied.has(p) &&
              w.land[p].type !== "食臺",
          ).length >= 3 &&
          waiting.action === "覓食"
        )
      ) {
        const exit = links(w, a.p).find(
          (p) =>
            allowed(w.land[p].type, p) &&
            !occupied.has(p) &&
            !waiting.path.includes(p) &&
            w.land[p].type !== "食臺",
        );
        if (exit !== undefined) {
          a.action = "避讓";
          a.path = [exit];
          continue;
        }
      }
    }
    // A detour around another animal can outlive its blocker. Only
    // reconsider after a full step, and only if the route can get shorter.
    if (
      !fish &&
      !crowded &&
      !nesting.has(a.id) &&
      !a.passage &&
      a.t === 0 &&
      a.path.length >= 3 &&
      a.action === "覓食"
    ) {
      const end = a.path.at(-1)!;
      if (
        a.path.length >
        Math.abs(x(end) - x(a.p)) + Math.abs(z(end) - z(a.p))
      ) {
        const shorter = route(
          w,
          a.p,
          true,
          (p) => food(p) !== undefined,
          (t, p) => allowed(t, p) && !occupied.has(p),
        );
        if (shorter && shorter.length < a.path.length) a.path = shorter;
      }
    }
    if (a.path.length && a.t === 0 && !a.passage) {
      const dest = a.path[0];
      if (occupied.has(dest)) {
        if (fish && a.action === "覓食") {
          a.path = [];
          a.action = "等候餵食";
          continue;
        }
        // Opposing trips to food and water can otherwise both choose
        // the same retreat forever. Search for a free lane to the resource.
        if (!fish && (a.action === "覓食" || a.action === "找水")) {
          // Use a nearby free water stop during an occupied feeder queue.
          // Do not displace a neighbour or divert a starving animal.
          if (heat && !bird && a.action === "覓食" && a.path.length === 1 &&
              a.thirst >= 60 && a.hunger < 75 && !nesting.has(a.id)) {
            const free = links(w, a.p).find(p => !occupied.has(p) &&
              allowed(w.land[p].type, p) && drink(p) && food(p) === undefined);
            if (free !== undefined) {
              a.path = [free];
              a.action = "找水";
              continue;
            }
          }
          const alternate = route(
            w,
            a.p,
            true,
            a.action === "找水" ? drink : (p) => food(p) !== undefined,
            (t, p) => allowed(t, p) && !occupied.has(p),
          );
          if (
            !crowded &&
            !nesting.has(a.id) &&
            (a.action === "覓食" || a.thirst >= 60 || a.energy < 20)
          ) {
            const blocker = index.get(occupied.get(dest)!);
            if (blocker && !nesting.has(blocker.id)) {
              if (waitForLane(w, a, blocker, occupied, alternate)) continue;
            }
          }
          // A social approach must yield to a hungry partner. Keep the
          // feeding route while the partner steps aside, avoiding a cycle
          // where both retreat and immediately converge again.
          if (!crowded && a.action === "覓食" && a.hunger >= 45 && catalog[a.species].domain === "陸地") {
            const peer = seeking?.get(a.id);
            if (peer && occupied.get(dest) === peer.id &&
                (a.hunger >= 60 || w.time - (a.brood ?? peer.brood)!.started >= 600) &&
                waitForLane(w, a, peer, occupied, alternate)) continue;
          }
          // Also account for a departing animal’s last reserved cell.
          // Keep the existing group and courtship routing priorities.
          if (
            !crowded &&
            !seeking?.has(a.id) &&
            ((a.action === "找水" &&
              w.land[dest].type === "池塘" &&
              drink(dest) &&
              (!alternate || alternate.length > 1)) ||
              (a.action === "覓食" &&
                alternate &&
                alternate.length > a.path.length * 2))
          ) {
            const leaving = index.get(occupied.get(dest)!);
            // The reservation persists through the step on which its owner arrives.
            if (
              leaving?.arrivalFrom === dest &&
              leaving.p !== dest &&
              !leaving.path.includes(dest)
            )
              continue;
            if (
              leaving &&
              leaving.p === dest &&
              leaving.t > 0 &&
              leaving.path[0] !== a.p
            ) {
              const wait = Math.ceil(
                ((1 - leaving.t) * 10) /
                  pace(leaving, catalog[leaving.species].speed),
              );
              const step = Math.ceil(10 / catalog[a.species].speed);
              if (
                !alternate ||
                wait + 1 < (alternate.length - a.path.length) * step
              )
                continue;
            }
          }
          if (crowded && (!alternate || alternate.length > a.path.length + 1)) {
            const blocker = w.animals.find((b) => b.p === dest);
            if (
              !blocker ||
              blocker.t > 0 ||
              blocker.timer > 0 ||
              (blocker.path[0] !== a.p &&
                (!blocker.path.length || !occupied.has(blocker.path[0])))
            )
              continue;
          }
          // Wait one tick for an occupied feeding spot unless the
          // departing animal must cross our cell to leave.
          if (
            !alternate &&
            food(dest) !== undefined &&
            a.action === "覓食" &&
            !w.animals.some((b) => b.p === dest && b.path[0] === a.p)
          )
            continue;
          if (alternate) {
            a.path = alternate;
            continue;
          }
        }
        const spare = near(a.p, w).find(
          (d) =>
            allowed(w.land[d].type, d) &&
            !occupied.has(d) &&
            Math.abs(w.land[d].h - w.land[a.p].h) <= 1,
        );
        a.path = spare === undefined ? [] : [spare];
        a.action = "避讓";
        continue;
      }
      if (bird) {
        const length = runway(w, a, occupied);
        if (length > 1) {
          a.passage = passageFor(w, a, length);
          for (let i = 1; i < length; i++) occupied.set(a.path[i], a.id);
        }
      }
      occupied.set(dest, a.id);
    }
    const before = a.p;
    if (move(a, pace(a, catalog[a.species].speed) / 10)) {
      if (before !== a.p) {
        a.arrivalFrom = before;
        if (a.passage && ++a.passage.crossed === a.passage.length)
          delete a.passage;
        if (fish) queues?.clear();
      }
      a.energy = Math.max(
        0,
        a.energy - 0.12 * effort(a) ** 2 * (1 + 0.23 * youth(a, w.time)) * energyCost(a, w.time,w),
      );
      if (!fish || a.path.length || a.hunger < 45 || food(a.p) === undefined)
        continue;
    }
    const c = w.land[a.p];
    const meal = food(a.p);
    if (a.hunger >= 45 && meal !== undefined) {
      const portion = takePortion(w.land[meal], a, index, w.time);
      if (bird && a.parents)
        for (const tray of w.land)
          if (tray.share?.child === a.id) delete tray.share;
      queues?.clear();
      if (fish) a.mealSource = meal;
      else a.mealPortion = portion;
      logEvent(a, w.time, "進食", a.hunger);
      if (a.mealPlan === -1) serveMeal(w,a);
      else if (!a.mealPlan && w.depot?.pantry) serveLocal(w,meal,a);
      if (w.life?.supplement) supplementMeal(w, a);
      a.hunger = 0;
      a.action = "進食";
      a.timer = eatingTicks;
      continue;
    }
    if (fish) {
      // A spent patient can otherwise remain in the standby queue forever.
      // Rest off the feeding cell before responding to the shore call.
      if (a.waterInjury && w.vet?.target === a.id && a.energy < 20 &&
          meal === undefined && !a.contact && a.hunger < 45 &&
          !isAirBreather(a.species)) {
        a.restEnergy = a.energy;
        a.timer = restTicks;
        a.action = "休息";
        continue;
      }
      // A sick or critical swimmer may leave the standby queue to meet the waiting
      // vet. Finish actual meals and movement first, and yield to air needs.
      if ((a.waterInjury || (a.health === 0 && w.life?.critical[a.id] !== undefined)) &&
          w.vet?.target === a.id && (a.waterInjury || !w.vet.staff.t) && !a.contact &&
          a.hunger < 85 && a.energy >= 20 && !seeking?.has(a.id) &&
          !(isAirBreather(a.species) &&
            w.time - (a.lastAir ?? 0) >= pelagic[a.species].dive)) {
        const bank = a.waterInjury ? visitBank(w,a,occupied) : w.vet.staff.p;
        const water = bank === undefined ? [] : links(w,bank).filter(p =>
          w.land[p].type === "池塘" && w.land[p].h === w.land[bank].h);
        const path = water.length && route(w,a.p,true,p=>water.includes(p),
          (t,p)=>allowed(t,p) && !occupied.has(p));
        if (path && path.length) {
          a.path = [path[0]];
          a.action = "巡遊";
          continue;
        }
      }
      // Queue behind a busy feeding lane. Keep one egress free for the
      // fish already eating. Use an alternate bank if it is reachable.
      const clear = (p: number) =>
        allowed(w.land[p].type, p) && !occupied.has(p);
      const feeding = (p: number) => food(p) !== undefined;
      const next = route(w, a.p, true, feeding, allowed);
      const lane = meal !== undefined ? a.p : next?.at(-1);
      const swimmers = near(a.p, w).filter(clear);
      if (lane !== undefined && next) {
        queues ??= new Map();
        let bank = queues.get(a.p);
        if (!bank) {
          const pond = pondAccess(w, a.p);
          // Allow four cells of travel before feeding becomes due.
          const joinAt = Math.floor(
            45 - 4 * Math.ceil(10 / catalog[a.species].speed) * 0.09,
          );
          const distances = new Map<number, number>();
          const distance = (p: number) => {
            if (!distances.has(p))
              distances.set(
                p,
                route(w, p, true, feeding, allowed)?.length ?? Infinity,
              );
            return distances.get(p)!;
          };
          const residents = w.animals.filter(
            (b) => pond.cells.has(b.p) && catalog[b.species].domain === "水生",
          );
          const members = residents.filter((b) => b.hunger >= joinAt);
          members.sort(
            (u, v) =>
              v.hunger - u.hunger ||
              distance(u.p) - distance(v.p) ||
              u.id - v.id,
          );
          const line = members.length
            ? channel(pond.cells, residents)
            : undefined;
          bank = {
            capacity: pond.stations.size,
            queue: members,
            moves: line && channelPlan(line, members, feeding),
          };
          // In a crowded basin both front swimmers can be boxed in. Propagate
          // a vacancy towards the first blocked approach, one real step at a
          // time. Never pull a swimmer through the head of the queue.
          const head = members[0];
          if (!line && head && head.hunger >= 45 && !head.path.length &&
              !near(head.p, w).some(clear) &&
              !feeding(head.p)) {
            const block = route(w,head.p,true,feeding,allowed)?.[0];
            if (block !== undefined && occupied.has(block)) {
              const vacancy = route(w,block,true,clear,(_,p)=>
                p!==head.p && pond.cells.has(p));
              if (vacancy?.length) bank.yieldStep = {
                from: vacancy.at(-2) ?? block, to: vacancy.at(-1)!
              };
            }
          }
          for (const p of pond.cells) queues.set(p, bank);
        }
        const { queue, capacity } = bank;
        if (bank.moves) {
          const step = bank.moves.get(a.id);
          if (step && clear(step.p)) {
            a.path = [step.p];
            a.action = step.yielding ? "讓出水道" : "覓食";
            continue;
          }
          if (a.energy >= 20 || a.hunger >= 45) {
            a.action = "等候餵食";
            continue;
          }
          // A tired standby can use the normal rest path below.
        } else {
          if (bank.yieldStep?.from === a.p && clear(bank.yieldStep.to)) {
            a.path = [bank.yieldStep.to];
            a.action = "讓出水道";
            continue;
          }
          const rank = queue.indexOf(a);
          if (rank >= 0 && rank < capacity) {
            const direct = route(w, a.p, true, feeding, (_, d) => clear(d));
            if (direct?.length) {
              a.path = direct;
              a.action = "覓食";
            } else if (next.length > 1 && clear(next[0])) {
              a.path = [next[0]];
              a.action = "覓食";
            } else {
              a.action = "等候餵食";
            }
            continue;
          }
          // At a fork, yield toward a toy when no fish is queuing.
          // Otherwise the same idle exit can strand the swimmer in a loop.
          if (meal !== undefined && w.enrichment && !queue.length &&
              !visits.has(a.id) && !nesting.has(a.id) &&
              !isAirBreather(a.species) &&
              choosePlay(w, a, occupied, allowed, true)) continue;
          if (meal !== undefined || queue.length) {
            const leader = queue[0];
            // Reserve the accessible approach. Otherwise a fish that has
            // yielded can turn around and immediately block the fork again.
            const openLane = leader
              ? route(w, leader.p, true, feeding, (_, p) => clear(p))
              : null;
            const block =
              openLane ??
              (leader ? route(w, leader.p, true, feeding, allowed) : []);
            if (
              rank >= 1 &&
              next.length > 2 &&
              clear(next[0]) &&
              !block?.includes(next[0])
            ) {
              a.path = [next[0]];
              a.action = "覓食";
              continue;
            }
            const away =
              swimmers.find(
                (p) =>
                  !feeding(p) && !block?.includes(p) && !near(lane, w).includes(p),
              ) ??
              swimmers.find(
                (p) =>
                  !feeding(p) &&
                  ((!next.length && !openLane?.length) || !block?.includes(p)),
              ) ??
              // At a fork with two feeding cells served by one tray, the
              // waiting swimmer must be able to pull into the spare bay.
              (block?.includes(a.p)
                ? swimmers.find((p) => feeding(p) && !block.includes(p))
                : undefined);
            if (
              away !== undefined &&
              (next.length <= 1 ||
                block?.includes(a.p) ||
                // Let the second row clear a side pocket when the leader's
                // lane is boxed in by two or more waiting fish.
                (!openLane &&
                  leader &&
                  !leader.path.length &&
                  block?.some(
                    (p) =>
                      occupied.has(p) &&
                      near(p, w).includes(a.p) &&
                      !near(p, w).some(
                        (q) => clear(q) && !feeding(q) && !block.includes(q),
                      ) &&
                      w.animals.some(
                        (b) => b.p === p && !b.path.length && !b.timer,
                      ),
                  )))
            ) {
              a.action = "讓出水道";
              a.path = [away];
              continue;
            }
            if (queue.length) {
              a.action = "等候餵食";
              continue;
            }
          }
        }
      }
    }
    // Breathe between trips, never interrupt a reserved feeding approach.
    if (
      isAirBreather(a.species) &&
      !a.path.length &&
      !a.contact &&
      w.time - (a.lastAir ?? 0) + (isCetacean(a.species) && visits.has(a.id) ? recognitionTicks + holdTicks : 0) >= pelagic[a.species].dive
    ) {
      a.action = "浮升換氣";
      a.timer = surfaceTicks;
      a.lastAir = w.time;
      logEvent(a, w.time, "浮升換氣");
      continue;
    }
    if (a.thirst >= 40 && drink(a.p)) {
      logEvent(a, w.time, "飲水", a.thirst);
      a.thirst = 0;
      a.action = "飲水";
      a.timer = drinkingTicks;
      continue;
    }
    if (
      (a.energy < 20 || (a.energy < 40 && a.hunger < 45 && a.thirst < 40 &&
        quietRemaining(w,a) > 0)) &&
      (fish || (a.hunger < 45 && a.thirst < 40) || a.energy === 0)
    ) {
      // Do not sleep on the only serving point with another animal
      // waiting. A spent animal must still be able to rest in place.
      if (
        crowded &&
        a.energy > 0 &&
        c.type === "食臺" &&
        w.animals.some((b) => b.action === "覓食" && b.path[0] === a.p)
      ) {
        const spare = links(w, a.p).find(
          (p) => w.land[p].type === "草地" && !occupied.has(p),
        );
        if (spare !== undefined) {
          a.action = "避讓";
          a.path = [spare];
          continue;
        }
      }
      a.restEnergy = a.energy;
      a.timer = restTicks;
      a.action = "休息";
      continue;
    }
    if (a.action === "讓出飲水點" && a.hunger < 45 && a.thirst < 40) {
      a.action = "巡遊";
      a.timer = 12;
      continue;
    }
    // Keep the short route from a busy feeder clear after drinking.
    if (
      !fish &&
      !crowded &&
      w.land[a.p].type === "池塘" &&
      a.action === "飲水" &&
      a.hunger < 45 &&
      drink(a.p) &&
      near(a.p, w).some((p) => {
        const next = index.get(occupied.get(p) ?? -1);
        return (
          next &&
          next.species === a.species &&
          next.thirst >= 60 &&
          ((next.p === p && next.action === "進食") ||
            (next.path[0] === p && next.action === "覓食" && next.t > 0)) &&
          w.land[p].type === "食臺" &&
          !links(w, p).some(
            (q) =>
              q !== a.p &&
              allowed(w.land[q].type, q) &&
              (!occupied.has(q) || occupied.get(q) === next.id) &&
              (drink(q) ||
                links(w, q).some(
                  (r) =>
                    r !== a.p &&
                    allowed(w.land[r].type, r) &&
                    !occupied.has(r) &&
                    drink(r),
                )),
          )
        );
      })
    ) {
      const spare = links(w, a.p).find(
        (p) =>
          allowed(w.land[p].type, p) &&
          !occupied.has(p) &&
          w.land[p].type !== "食臺" &&
          !near(p, w).some((n) => w.land[n].type === "食臺"),
      );
      if (spare !== undefined) {
        a.action = "讓出飲水點";
        a.path = [spare];
        continue;
      }
    }
    if (crowded) {
      const trip = provisionTrip(w, a, occupied);
      if (trip) {
        a.path = trip.path;
        a.action = trip.kind;
        continue;
      }
    }
    // A waiting shore vet can call an idle swimmer one safe cell at a time.
    // Never displace another animal or interrupt feeding, air or rest.
    if (fish && w.vet?.target === a.id && !w.vet.staff.t &&
        a.hunger < 45 && a.energy >= 20 && !seeking?.has(a.id) && !a.contact) {
      const bank = w.vet.staff.p;
      const water = links(w, bank).filter(p =>
        w.land[p].type === "池塘" && w.land[p].h === w.land[bank].h);
      if (water.length) {
        const path = route(w, a.p, true, p=>water.includes(p),
          (type,p)=>allowed(type,p) && !occupied.has(p));
        if (path?.length) {
          a.path = [path[0]];
          a.action = "巡遊";
          continue;
        }
      }
    }
    const relative = visits.get(a.id);
    if (relative && !seeking?.has(a.id) && !seeking?.has(relative.id)) {
      const rendezvous =
        bird && relative.t > 0 && !relative.passage
          ? relative.path[0]
          : relative.p;
      const approach = route(
        w,
        a.p,
        true,
        (p) =>
          near(p, w).includes(rendezvous) &&
          w.land[p].h === w.land[rendezvous].h &&
          w.land[p].type !== "食臺" &&
          w.land[rendezvous].type !== "食臺",
        (type, p) => allowed(type, p) && !occupied.has(p),
      );
      if (approach) {
        a.action = "社交";
        // Re-evaluate at each cell so we do not chase an old position.
        a.path = approach.slice(0, 1);
        if (!a.path.length) a.timer = 18;
        continue;
      }
    }
    const mate = seeking?.get(a.id);
    if (
      w.rainUntil &&
      !mate &&
      !relative &&
      !a.contact &&
      seekCover(w, a, occupied)
    )
      continue;
    // Once a land pair has spent a day pursuing each other, let the
    // stationary partner keep the destination stable for the last step.
    // Reconsider on every tick rather than blocking a trip for food or water.
    if (
      mate && catalog[a.species].domain === "陸地" &&
      w.time - (a.brood ?? mate.brood)!.started >= 600 &&
      mate.action === "社交" && mate.path.length === 1 &&
      near(a.p, w).includes(mate.path[0]) &&
      w.land[mate.path[0]].h === c.h && w.land[mate.path[0]].type === "草地" &&
      c.type === "草地" && !drink(a.p) &&
      a.hunger < 45 && a.thirst < 40 && a.energy >= 20
    ) {
      a.action = "社交";
      continue;
    }
    // After three park days without contact, give a flying partner a
    // stationary target between feeding trips. Only wait on a free perch
    // with a level approach, never while airborne or blocking a resource.
    if (
      bird && mate && a.brood && w.time - a.brood.started >= 3 * 600 &&
      mate.action === "社交" && mate.path.length && near(a.p, w).includes(mate.path.at(-1)!) &&
      a.hunger < 45 && a.thirst < 40 && a.energy >= 20 &&
      w.land[a.p].type === "草地" && !drink(a.p) &&
      near(a.p, w).some(p => w.land[p]?.type === "草地" &&
        w.land[p].h === w.land[a.p].h && (p === mate.p || !occupied.has(p)))
    ) {
      a.action = "社交";
      a.timer = 40;
      continue;
    }
    // A slow benthic pair can exhaust its entire feeding interval chasing a
    // stale destination. Hold the dam off the feeder while the sire is near,
    // and let the approaching shark replan after every completed segment.
    if (mate && isBenthos(a.species) && a.hunger < 38 && mate.hunger < 38) {
      if (a.brood && meal === undefined && mate.action !== "休息") {
        const distance =
          Math.abs(x(a.p) - x(mate.p)) + Math.abs(z(a.p) - z(mate.p));
        if (distance <= 2) {
          a.action = "社交";
          a.timer = 12;
          continue;
        }
      }
    }
    // Avoid chasing a moving destination. At a safe meeting cell the female
    // can wait while the male is walking to the adjacent cell. Urgent needs
    // and access to the feeding lane take precedence.
    if (
      (fish ||
        ((isPermian(a.species) || isBeakedGrazer(a.species) || isDromaeosaur(a.species)) &&
          a.hunger < 45 &&
          a.thirst < 40 &&
          !drink(a.p))) &&
      mate &&
      a.brood &&
      food(a.p) === undefined &&
      mate.action === "社交" &&
      mate.path.length &&
      near(a.p, w).includes(mate.path.at(-1)!)
    ) {
      a.action = "社交";
      a.timer = 40;
      continue;
    }
    if (w.canopy && !mate && !relative && !nesting.has(a.id) && seekFrame(w,a,occupied,allowed)) continue;
    if (
      w.enrichment &&
      !mate &&
      !relative &&
      !nesting.has(a.id) &&
      !queues?.get(a.p)?.queue.length &&
      choosePlay(w, a, occupied, allowed, fish)
    ) continue;
    const young =
      a.parents && tendsYoung(a) && youth(a, w.time) > 0.48
        ? a.parents
        : undefined;
    if(w.society?.active&&w.society.herds&&!mate&&!relative&&!young&&!nesting.has(a.id)&&eligible(a)){
      const step=regroup(w,a,(herding??=herds(w)).get(a.id),occupied);
      if(step!==undefined){a.path=[step];a.action="社交";continue}
    }
    // Yield only the last discretionary step of a booked land visit.
    // Never interrupt an existing stride, a meal, a family contact or rest.
    const clinician=w.vet;
    if(clinician?.target===a.id && clinician.orders.includes(a.id) &&
       w.time-clinician.started>120 && catalog[a.species].domain==="陸地" &&
       !mate && !a.contact && !a.passage && !w.watch?.incident &&
       a.hunger<45 && a.thirst<40 && a.energy>=20 && clinician.staff.t &&
       c.type==="草地" && links(w,a.p).includes(clinician.staff.path[0])) {
      a.action="巡遊";
      continue;
    }
    const social=!!mate||random(w)<(young?0.55:inclination(w,a));
    const friend=w.society?.active&&social&&!mate&&!young&&!relative
      ? (familiar ??= friends(w,index,nesting)).get(a.id) : undefined;
    const choices: [number, string, (p: number) => boolean][] = [
      [fish ? -1 : a.hunger - 45, "覓食", (p) => food(p) !== undefined],
      [a.thirst - 40, "找水", drink],
      [
        friend ? 0 : -1,
        "社交",
        (p) => !!friend && w.land[p].type!=="食臺" && w.land[p].h===w.land[friend.p].h &&
          near(p, w).includes(friend.p) && (p===a.p||!occupied.has(p)),
      ],
      [
        social ? 0 : -1,
        "社交",
        (p) =>
          mate
            ? w.land[p].type !== "食臺" &&
              w.land[p].h === w.land[mate.p].h &&
              near(p, w).includes(mate.p)
            : (!crowded || w.land[p].type !== "食臺") &&
              near(p, w).some((n) => {
                const other = index.get(occupied.get(n) ?? -1);
                return (
                  other &&
                  other !== a &&
                  other.species === a.species &&
                  (!young || caregiver(a, other, w.time))
                );
              }),
      ],
    ];
    a.action = "巡遊";
    for (const [value, label, match] of choices.sort((a, b) => b[0] - a[0])) {
      if (value < 0) continue;
      let path = route(
        w,
        a.p,
        true,
        match,
        fish
          ? (t, p) => allowed(t, p) && !occupied.has(p) && food(p) === undefined
          : allowed,
      );
      // A passing neighbour may divide the pool. Cross an idle feed lane
      // only when no normal approach exists. Never wait in the lane.
      if (
        !path &&
        fish &&
        mate &&
        label === "社交" &&
        !queues?.get(a.p)?.queue.length
      )
        path = route(
          w,
          a.p,
          true,
          (p) => match(p) && food(p) === undefined,
          (t, p) => allowed(t, p) && !occupied.has(p),
        );
      if (path) {
        if (heat && !fish && !bird && label === "覓食" && path.length && a.thirst >= 40) {
          const water = waterFirst(w, a, path, rules,
            0.12 + heatLoad);
          if (water) {
            a.action = "找水";
            a.path = water;
            break;
          }
        }
        a.action = label;
        // Replan courtship at each landing so a slow pair will not trade
        // places on opposite sides of the pond chasing stale positions.
        a.path = (friend && label==="社交") || mate && (isBenthos(a.species) ||
          ((isBeakedGrazer(a.species) || isDromaeosaur(a.species)) && label === "社交"))
          ? path.slice(0, 1) : path;
        if (!path.length) a.timer = 40;
        break;
      }
    }
    if (a.action === "巡遊") {
      const options = near(a.p, w).filter(
        (d) =>
          allowed(w.land[d].type, d) &&
          Math.abs(w.land[d].h - c.h) <= 1 &&
          !occupied.has(d),
      );
      const free = options.filter((d) => food(d) === undefined);
      const legal = free.length ? free : options;
      // Only steer discretionary roaming. Feeding, flight, rest and rescue take precedence.
      const pool = w.quiet && (a.tension ?? 0) >= 25 && legal.length
        ? retreat(soundMap ??= sound(w).index, a.p, legal)
        : legal;
      if (pool.length) {
        const roll = random(w);
        a.path = [fish ? swimStep(w,a,pool,roll) : seekShade ? shadeStep(w,pool,roll) : pool[Math.floor(roll * pool.length)]];
      }
      else a.action = "受困";
    }
  }
  encounters(w, seeking);
  if (w.nursing) nurse(w, index);
  greet(w, index);
  hatch(w);
  if(w.society?.study)herdStudyTick(w);
  // Lazily share sight lines across admissions and service completions this tick.
  let decks: number[] | undefined;
  const animalsByDeck = new Map<number, Animal[]>();
  function audienceAt(p: number) {
    if (!animalsByDeck.has(p)) animalsByDeck.set(p, visibleAnimals(w, p));
    return animalsByDeck.get(p)!;
  }
  const visible = new Map<number, Species[]>();
  function subjects(p: number) {
    if (!visible.has(p))
      visible.set(p, [...new Set(audienceAt(p).map((a) => a.species))]);
    return visible.get(p)!;
  }
  const course=w.institute?.course;
  const inviteCourse=course?.active && !course.hold && course.available && !w.watch?.incident && supplied(w,gate) &&
    w.land[course.from].type==="觀景臺" && w.land[course.to].type==="觀景臺" ? course : undefined;
  function target(
    p: number,
    stage: number,
    interest?: Species,
    firstDeck?: number,
    seen?: Species,
    kind?: Outing["kind"],
    seats = 1,
    requireInterest = false,
  ) {
    if (stage === 2) return route(w, p, false, (d) => d === gate);
    if (stage === 1) return teaRoute(w, p);
    decks ??= w.land.flatMap((c, i) => (c.type === "觀景臺" ? [i] : []));
    let best: number[] | null = null,
      cost = Infinity;
    for (const d of decks) {
      if (d === firstDeck) continue;
      const options = subjects(d).filter((s) => s !== seen);
      if (!options.length || (requireInterest && interest && !options.includes(interest))) continue;
      const load = w.guests.filter((g) => g.phase === 0 && g.goal === d).length;
      if (load + seats > serviceRules.觀景臺.limit) continue;
      const path = route(w, p, false, (n) => n === d);
      if (!path?.length) continue;
      // Compare travel and service time in ticks, allowing a longer walk for a favourite.
      const score =
        (path.length / guestSpeed) *
          (kind === "家庭" ? 1.45 : kind === "探險" ? 0.68 : 1) +
        rainCost(w, path) +
        load * serviceRules.觀景臺.ticks * (kind === "朋友" ? 1.6 : 1) -
        (kind === "研習" &&
        w.institute?.exhibition &&
        options.some((n) => covered(w, n))
          ? 180
          : 0) -
        (w.docent && liveGuide(w,d) ? (kind==="研習" ? 130 : 40) : 0) -
        (interest && options.includes(interest) ? 120 : 0) -
        (inviteCourse?.available ? courseBonus(inviteCourse,d,firstDeck,seen,options) : 0);
      if (score < cost) {
        cost = score;
        best = path;
      }
    }
    return best;
  }
  const event = inSession(w) ? w.openDay : undefined;
  const ad=w.campaign ? invitation(w) : undefined;
  const slot = event ? w.time - event.start : w.time;
  const regular = w.open &&
    slot % (event ? 4 : 26) === 0 &&
    (event || w.guests.length < 200) &&
    (!sky ||
      slot % (event ? 8 : 52) === 0 ||
      (sky.light !== "夜間" &&
        sky.weather !== "降雪" &&
        !(w.rainUntil && sky.weather === "暴雨")));
  if (ad || regular) {
    const species = [...new Set(w.animals.map((a) => a.species))];
    const interest = ad?.species ?? species[w.next % species.length];
    const arrival = ad ? Math.ceil(w.time/26) : slot / (event ? 4 : 26);
    const group = w.parties ? arriving(w, arrival) : undefined;
    const size = group?.size ?? 1;
    const path = target(
      gate,
      0,
      interest,
      undefined,
      undefined,
      group?.kind,
      size,
      !!ad,
    );
    if (ad && !w.open) ad.waves.push({size,status:"休園"});
    else if (ad && sky && ad.waves.length % 2 && (sky.light==="夜間" || sky.weather==="降雪" || (w.rainUntil && sky.weather==="暴雨"))) ad.waves.push({size,status:"天候"});
    else if (ad && (!path?.length || w.guests.length+size>200)) ad.waves.push({size,status:"無席"});
    else if (event && w.guests.length + size > event.limit) event.full += size;
    else if (event && !path?.length) event.unavailable += size;
    else if (path?.length && w.guests.length + size <= 200) {
      const fee = w.pricing.fee - (ad?.discount ?? 0);
      if (fee > 25 && fee > priceCeiling(displaySpecies(w).size, arrival)) {
        if (w.trends) quote(w, size, 0);
        w.pricing.declined += size;
        if (event) event.denied += size;
        if (ad) ad.waves.push({size,status:"超價"});
      } else {
        if (ad) ad.waves.push({size,status:"購票",first:w.next,fee});
        for (let member = 0; member < size; member++)
          w.guests.push({
            ...(group ? { outing: outing(w.next, group) } : {}),
            p: gate,
            id: w.next++,
            path: group ? [...path] : path,
            goal: path.at(-1)!,
            t: 0,
            phase: 0,
            budget: 70 - fee,
            visit: startVisit(w.time),
            interest,
            wait: 0,
          });
        if (event) {
          event.accepted += size;
          event.sales += fee * size;
        }
        if (w.trends) quote(w, size, fee);
        w.tickets += fee * size;
        w.cash += fee * size;
      }
    }
  }
  const passengers = w.transport?.line ? shuttleTick(w) : undefined;
  const aerial = w.cable?.line ? cableTick(w, passengers) : undefined;
  const afloat=w.boat?.line?boatTick(w,passengers,aerial):undefined;
  const skyRiders=w.balloon?.line?balloonTick(w,passengers,aerial):undefined;
  for (const g of w.guests) {
    if (g.teaOffer && (g.goal !== g.teaOffer.p || g.phase !== 1)) delete g.teaOffer;
    if (g.outing) needs(w, g);
    if (
      afloat?.has(g.id) ||
      skyRiders?.has(g.id) ||
      aerial?.has(g.id) ||
      passengers?.has(g.id) ||
      (g.outing && together(w, g))
    )
      continue;
    if (w.cleaning && g.visit && (w.cleaning.sites[g.p]?.loose ?? 0) >= 3) g.visit.dirty = true;
    const flooded = submerged(w,g.p);
    if (flooded && w.drainage && g.visit && !g.visit.discomfort) {
      const storm=w.hazards?.current;
      if (storm?.kind==="風暴" && storm.start<=w.time && !storm.protected) storm.exposed++;
      g.visit.discomfort = true;
    }
    if (w.shelters && threshold(w,g))continue;
    if (move(g, flooded ? guestSpeed * 0.55 : guestSpeed)) continue;
    if (g.p !== g.goal) {
      g.path = route(w, g.p, false, (d) => d === g.goal) ?? [];
      continue;
    }
    if (g.refuge!==undefined) continue;
    if (g.outing?.rest && restTick(w, g)) continue;
    if (g.phase === 2) {
      if (g.visit && g.p === gate) {
        if (w.funding) departure(w, g);
        if (w.campaign) campaignExit(w,g);
        if (w.trends) evaluate(w, g.visit);
        completeVisit(w.reviews, g.visit, w.time);
      }
      g.phase = 3;
      continue;
    }
    const c = w.land[g.p];
    if (c.gift && g.phase === 1) {
      checkout(w,g);
      continue;
    }
    const rules = service(c.type);
    if (g.phase === 1 && (!supplied(w, g.p) || closedForRepair(w, g.p))) {
      // Complete no sale on interrupted service. Guests already walking to
      // this counter are safely rerouted on reaching the public tile.
      if (c.queue[0] === g.id) c.service = 0;
      c.queue = c.queue.filter((id) => id !== g.id);
      g.wait = 0;
      const alt = teaRoute(w, g.p, true, g, teaAudit);
      if (alt) {
        g.redirected = true;
        g.goal = alt.at(-1)!;
        g.path = alt;
      } else {
        delete g.redirected;
        g.phase = 2;
        g.goal = gate;
        g.path = target(g.p, 2) ?? [];
      }
      continue;
    }
    if (!rules) {
      g.phase = 2;
      g.goal = gate;
      continue;
    }
    // One extra walk at most, even if another shop sells out on the way.
    // Only new arrivals can switch. Existing FIFO positions are never lost.
    if (
      g.phase === 1 &&
      !g.redirected &&
      !c.queue.includes(g.id) &&
      (c.queue.length >= rules.limit || c.stock <= c.queue.length)
    ) {
      const alt = teaRoute(w, g.p, true, g, teaAudit);
      if (alt) {
        g.path = alt;
        g.goal = alt[alt.length - 1];
        g.redirected = true;
        continue;
      }
    }
    if (!c.queue.includes(g.id) && c.queue.length < rules.limit)
      c.queue.push(g.id);
    if (c.queue.includes(g.id) && ++g.wait < 400) {
      if (c.queue[0] !== g.id) {
        if (g.visit) g.visit[g.phase === 0 ? "deckWait" : "teaWait"]++;
        continue;
      }
      // Only the guest actually occupying the lookout samples its view.
      // Hold the latest sighting until checkout, even if the animal moves.
      if (!g.phase) {
        const options = audienceAt(g.p);
        const animal = subject(options, g);
        if (animal) g.glimpse = observe(w.time, animal, options);
      }
      if (++c.service < rules.ticks) continue;
      if (!g.phase && g.glimpse) {
        const watched = w.animals.find((a) => a.id === g.glimpse!.subject);
        if (watched) {
          if (g.visit) {
            g.visit.views++;
            if (watched.species === g.interest) g.visit.favorite = true;
          }
          w.views++;
          if (course) graduate(w,g,watched.species);
          const taught = w.docent && guided(w,g,watched.species);
          if (!taught && lesson(w, watched.species) && g.visit) g.visit.learned = true;
          c.sightings = (c.sightings ?? 0) + 1;
          recordView(c, g.glimpse);
          if (g.firstDeck === undefined) g.seen = watched.species;
        }
      }
      const fee = c.type === "茶屋" ? teaCharge(c, g) : rules.fee;
      if (
        g.phase === 1 &&
        rules.requiresStock &&
        c.stock &&
        g.budget >= fee
      ) {
        if (g.visit) g.visit.tea = true;
        refreshment(g);
        g.budget -= fee;
        c.stock--;
        w.cash += fee;
        w.sales += fee;
        if (w.cleaning) discard(w,g.p);
        recordTea(w, g.p, fee);
        countTea(w,c,fee);
        if (w.personnel) usedFacility(w, g.p);
      }
    }
    if (c.queue[0] === g.id) c.service = 0;
    c.queue = c.queue.filter((i) => i !== g.id);
    g.wait = 0;
    delete g.glimpse;
    delete g.redirected;
    let path: number[] | null = null;
    if (!g.phase && g.firstDeck === undefined) {
      g.firstDeck = g.p;
      path = target(g.p, 0, g.interest, g.firstDeck, g.seen, g.outing?.kind);
    }
    if (!path) {
      g.phase++;
      if (g.phase === 1) path = teaRoute(w, g.p, false, g, teaAudit);
      if (!path && w.retail) {
        path = shopRoute(w, g) ?? null;
        if (path) g.phase = 1;
      }
    }
    if (!path) {
      g.phase = 2;
      path = target(g.p, 2);
    }
    g.goal = path?.at(-1) ?? gate;
    g.path = path ?? [];
    if (g.outing) finalStop(w, g);
    if (course) enroll(w,g);
  }
  w.guests = w.guests.filter((g) => g.phase < 3);
  if (course) reconcile(w);
  crowdStep(w);
  if (w.utilities) utilitiesTick(w);
  if (w.funding?.current) fundingTick(w);
  if (w.finance?.loan) collectDue(w);
  if (w.district?.grant) grantTick(w);
  if (w.expedition) judge(w);
}
export function visibleAnimals(w: World, p: number) {
  return w.animals.filter(
    (a) =>
      !w.vet?.ward?.ids.includes(a.id) &&
      (x(a.p) - x(p)) ** 2 + (z(canopyCell(a)) - z(p)) ** 2 <= 10 &&
      clearSight(w, p, canopyCell(a)),
  );
}
export function sightings(w: World, p: number) {
  return [...new Set(visibleAnimals(w, p).map((a) => a.species))];
}
export function clearSight(w: World, p: number, d: number) {
  const dx = x(d) - x(p),
    dz = z(d) - z(p);
  const steps = Math.max(Math.abs(dx), Math.abs(dz));
  for (let k = 1; k < steps; k++) {
    const tile =
      w.land[
        shiftTile(p, Math.round((dx * k) / steps), Math.round((dz * k) / steps))
      ];
    const eye =
      (w.land[p].h * 0.52 + 1.8) * (1 - k / steps) +
      ((w.land[d].h * 0.52 + 0.35) * k) / steps;
    if (
      tile.type === "林木" ||
      tile.type === "禮品店" ||
      tile.type === "茶屋" ||
      tile.type === "驛站" ||
      tile.h * 0.52 > eye
    )
      return false;
  }
  return true;
}
export function demo(
  species: Species = "灣鱷",
  juvenile = false,
  breeding = false,
) {
  const w = fresh();
  // The extra shore and feeding lane leave 24 grazeable cells for plated animals.
  const south =
    11 +
    (isStegosaur(species)
      ? Math.max(0, Math.ceil((3 * scrub[species].space.area - 24) / 7))
      : isGrazer(species)
      ? Math.max(0, Math.ceil((3 * pasture[species].area - (isPrimate(species) || isSauropod(species) || isElephant(species) ? 24 : 26)) / 7))
      : 0);
  for (let i = 3; i <= 11; i++)
    for (let j = 4; j <= south; j++)
      if (i === 3 || i === 11 || j === 4 || j === south)
        // A side deck overlooks the feeding lane and sustains supply costs
        // across the long juvenile phase of the ceratopsian exhibits.
        edit(
          w,
          i + j * N,
          // Let keepers reach the eastern feeding ledge after expanding the pool.
          j === 4 && (i === 4 || (i === 9 && (isSkate(species) || species === "鏈紋貓鯊" || species === "草魚" || (breeding && species === "歐鯽"))))
            ? "工作門"
            : (isPrimate(species) || isSauropod(species) || isElephant(species) || species === "亞洲黑熊" || isBeakedGrazer(species) || isDromaeosaur(species)) && j === 4 && i === 6
              ? "觀景臺"
              : "圍欄",
        );
  for (let j = 1; j <= 3; j++) edit(w, 7 + j * N, j === 3 ? "觀景臺" : "步道");
  for (let i = 4; i <= 10; i++)
    if (i !== 7) edit(w, i + 3 * N, i === 5 ? "茶屋" : "步道");
  if (catalog[species].domain === "水生") {
    for (let j = 5; j <= 7; j++)
      for (let i = 6; i <= 8; i++) edit(w, i + j * N, "池塘");
    // Three adult benthic fish need twelve cells even before the first clutch.
    if (!breeding && isBenthos(species))
      for (let i = 6; i <= 8; i++) edit(w, i + 8 * N, "池塘");
    const wide =
      isAirBreather(species) || species === "草魚" ||
      (breeding &&
        (species in salmonids || species === "歐鯽" || isPercid(species) || isBenthos(species)));
    if (wide) {
      for (let j = 8; j <= 9; j++)
        for (let i = 6; i <= 8; i++) edit(w, i + j * N, "池塘");
      for (let j = 6; j <= 9; j++) edit(w, 5 + j * N, "池塘");
    }
    // Keep both feeding ledges clear of the prescribed five-cell water run.
    if (breeding && (isAirBreather(species) || species === "草魚")) edit(w, 9 + 8 * N, "池塘");
    edit(w, 5 + 5 * N, "食臺");
    edit(w, 9 + 7 * N, "食臺");
    // The slower juvenile needs a free approach to leave the feeding queue and rest.
    if (juvenile && !breeding && species === "鏈紋貓鯊") edit(w, 5 + 6 * N, "食臺");
    if (species === "歐鯽") edit(w, breeding ? 4 + 8 * N : 5 + 6 * N, "食臺");
    // Slow bottom dwellers need another approach away from the queue to meet.
    if (breeding && (isSkate(species) || species === "鏈紋貓鯊")) edit(w, 4 + 8 * N, "食臺");
    for (const p of [7 + 5 * N, 6 + 7 * N, 8 + 6 * N])
      edit(w, p, species, juvenile && w.animals.length === 0);
    w.open = true;
    hire(w, true);
    return w;
  }
  for (let j = 6; j <= 9; j++)
    for (let i = 7; i <= (species === "洞熊" ? 9 : 10); i++)
      if ((i - 8.7) ** 2 + (j - 7.2) ** 2 < 4.9) edit(w, i + j * N, "池塘");
  edit(w, 6 + 6 * N, "食臺");
  if ((crocodilian(species) && species!=="灣鱷") || isPermian(species) || isDenMammal(species) || isTerrapin(species) || isBeakedGrazer(species) || isDromaeosaur(species))
    edit(w, 8 + 5 * N, "食臺");
  if (isGrazer(species)) {
    edit(w, 8 + 5 * N, "食臺");
    if (pasture[species].extraTray) edit(w, 5 + 5 * N, "食臺");
  }
  if (catalog[species].domain === "飛行") edit(w, 5 + 6 * N, "食臺");
  // A second approach away from the takeoff lane keeps the small
  // fossil pair from queuing on the same corner while courting.
  if (species === "真雙型齒翼龍" || species === "掘頜龍") edit(w, 6 + 8 * N, "食臺");
  // A second shore lets the young reach water from the western feeder
  // without crossing the adult pair at the main pond.
  if (isPrimate(species) || isSauropod(species) || isElephant(species) || species==="亞洲黑熊" || isBeakedGrazer(species) || isDromaeosaur(species)) edit(w, 4 + 9 * N, "池塘");
  if (isPrimate(species)) buildCanopy(w, 6 + 9 * N);
  if (species === "阿馬加龍" || species === "亞洲黑熊" || species === "喙嘴翼龍" || species === "鑽紋龜" || species === "祖尼角龍" || species === "原角龍" || isStegosaur(species) || isAnkylosaur(species) || isHadrosaur(species))
    edit(w, 4 + 8 * N, "食臺");
  edit(
    w,
    (catalog[species].domain === "飛行" ? 9 : 7) + 5 * N,
    species,
    juvenile,
  );
  // Stage the long-tailed pair along opposite banks, clear of the feeder junction.
  edit(w, species === "阿馬加龍" ? 6 + 9 * N : 5 + 7 * N, species);
  w.open = true;
  hire(w, true);
  return w;
}
