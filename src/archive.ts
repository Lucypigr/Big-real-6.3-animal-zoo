import {validLots} from "./expansion.ts";
import { validSize } from "./board.ts";
import { validTea } from "./tea.ts";
import { validPantry } from "./pantry.ts";
import {validMeal} from "./nutrition.ts";
import { nursingPair } from "./nursing.ts";
import {validBush} from "./shrubs.ts";
import {validSurface} from "./surface.ts";
import { isWood, nativeOak } from "./woodland.ts";
import { validTrends } from "./trends.ts";
import {validDepot} from "./depot.ts";
import { validIncidents } from "./incidents.ts";
import {validStudy} from "./herdStudy.ts";
import {validAmenities} from "./amenities.ts";
import { validInns } from "./inn.ts";
import {validShelters} from "./shelter.ts";
import {validBoat} from "./boat.ts";
import {validBalloon} from "./balloon.ts";
import { validShifts } from "./shifts.ts";
import {validBridges} from "./bridge.ts";
import {validSociety} from "./bonds.ts";
import {validSound} from "./crowdNoise.ts";
import {validWorkzones} from "./workzones.ts";
import { validLife } from "./lifetime.ts";
import { crewExit } from "./staffRoad.ts";
import { validPassports } from "./passport.ts";
import { unloadTicks, validSkills } from "./staffSkill.ts";
import { validCart } from "./circuit.ts";
import { validDrainage } from "./drainage.ts";
import { validGuide } from "./docent.ts";
import { validCleaning } from "./cleaning.ts";
import { validFunding, supportIncome } from "./funding.ts";
import {validRetail} from "./gift.ts";
import { validCampaign } from "./marketing.ts";
import { validDay } from "./openDay.ts";
import { validPersonnel } from "./personnel.ts";
import {validTreetop} from "./treetop.ts";
import {validCanopy} from "./canopy.ts";
import {validClimbs} from "./climb.ts";
import { validEnrichment } from "./enrichment.ts";
import { validMixing } from "./mixing.ts";
import { validCable } from "./cable.ts";
import { isAirBreather, surfaceTicks } from "./ichthyosaurs.ts";
import { validOutings } from "./outing.ts";
import { validWorkshop } from "./workshop.ts";
import { validTraining } from "./tutorial.ts";
import { validWeatherInjury, validHazards } from "./hazards.ts";
import { validClimate } from "./climate.ts";
import { validTransport } from "./transport.ts";
import { validGroup } from "./federation.ts";
import { validVet } from "./vet.ts";
import { validWatch } from "./safety.ts";
import { validWaterInjury, validUtilities } from "./utilities.ts";
import { cashSupport, validBacking } from "./sandboxCash.ts";
import { validExpedition, capital } from "./expedition.ts";
import { validResearch } from "./research.ts";
import { validInstitute } from "./institute.ts";
import { validFinance, upgradeLedger, transfers } from "./finance.ts";
import { showerTicks } from "./rain.ts";
import { validVisit, validReviews } from "./reviews.ts";
import { eligible, shelfLife, familySlot } from "./sharing.ts";
import { validObservation } from "./observation.ts";
import { validFamilies } from "./family.ts";
import { validJournal } from "./journal.ts";
import { validWalk } from "./crowd.ts";
import { maxRun, runway, held, validCrest } from "./flight.ts";
import { inFlight, planarContact, recognitionTicks } from "./encounters.ts";
import {
  hire,
  serviceRules,
  fares,
  route,
  links,
  keeperWay,
  receivingEdges,
  fresh,
  gate,
  price,
  catalog,
  N,
  near,
  type World,
} from "./world.ts";
const int = (n: number) => Number.isSafeInteger(n) && n >= 0;

function requireValue(ok: boolean) {
  if (!ok) throw Error("存檔格式無效，原有進度不變");
}
export function decode(raw: string) {
  return parse(raw, false);
}
function parse(
  raw: string,
  child: boolean,
): {
  world: World;
  date: string;
  motion?: unknown;
} {
  requireValue(raw.length <= 3000000);
  const data = JSON.parse(raw),
    w: World = data.world;
  const cell = (n:number)=>int(n) && n<w.land.length;
  requireValue(
    typeof data.date === "string" && Number.isFinite(Date.parse(data.date)),
  );
  requireValue(
    w.version === 1 && Array.isArray(w.land) && validSize(w.land.length) && w.land[gate].type === "入口",
  );
  requireValue(
    w.rainUntil === undefined ||
      (int(w.rainUntil) &&
        w.rainUntil > w.time &&
        w.rainUntil - w.time <= showerTicks),
  );
  if (!Object.hasOwn(w, "reviews")) w.reviews = [];
  requireValue(validReviews(w.reviews, w.time));
  if (!Object.hasOwn(w, "pricing")) w.pricing = fresh().pricing;
  requireValue(fares.includes(w.pricing?.fee) && int(w.pricing.declined));
  if (!Object.hasOwn(w, "keeper")) {
    w.keeper = null;
    if (w.staff === true) hire(w, true);
  }
  for (const key of Object.keys(fresh()) as (keyof World)[])
    requireValue(typeof w[key] === typeof fresh()[key]);
  requireValue(validLots(w));
  upgradeLedger(w);
  requireValue(
    [w.next, w.time, w.seed, w.sales, w.tickets, w.views, w.spent].every(int) &&
      Number.isSafeInteger(w.cash) &&
      validFinance(w) &&
      validExpedition(w) &&
      validBacking(w) &&
      w.cash ===
        capital(w.expedition) +
          cashSupport(w) +
          transfers(w) +
          (w.boat?.income ?? 0) +
          (w.balloon?.income ?? 0) +
          (w.cable?.income ?? 0) +
          (w.transport?.income ?? 0) +
          (w.salvage ?? 0) +
          supportIncome(w) +
          (w.amenities?.income ?? 0) +
          (w.inns?.income ?? 0) +
          (w.docent?.income ?? 0) +
          (w.retail?.income ?? 0) +
          w.sales +
          w.tickets -
          w.spent +
          (w.finance?.loan?.balance ?? 0),
  );
  requireValue(
    Array.isArray(w.animals) &&
      Array.isArray(w.guests) &&
      w.animals.length <= w.land.length &&
      w.guests.length <= 200,
  );
  const ids = new Set<number>();
  for (const a of [...w.animals, ...w.guests]) {
    requireValue(
      int(a.id) &&
        a.id > 0 &&
        a.id < w.next &&
        !ids.has(a.id) &&
        cell(a.p) &&
        Number.isFinite(a.t) &&
        a.t >= 0 &&
        a.t < 1,
    );
    ids.add(a.id);
    requireValue(
      w.land[a.p].wingOf===undefined && w.land[a.p].type !== "員工道" && Array.isArray(a.path) &&
        a.path.length < w.land.length &&
        (a.t === 0 || a.path.length > 0) &&
        a.path.every(
          (d, i) => cell(d) && w.land[d].wingOf===undefined && w.land[d].type !== "員工道" && near(i ? a.path[i - 1] : a.p, w).includes(d),
        ),
    );
  }
  for (const a of w.animals)
    requireValue(
      Object.hasOwn(catalog, a.species) &&
        validMeal(a) && validJournal(a,w.time,catalog[a.species].domain==="水生",w.land.length) &&
        (a.lastAir === undefined ||
          (isAirBreather(a.species) &&
            int(a.lastAir) &&
            a.lastAir <= w.time)) &&
        (a.action !== "浮升換氣" ||
          (isAirBreather(a.species) &&
            a.lastAir !== undefined &&
            int(a.timer) &&
            a.timer <= surfaceTicks &&
            !a.path.length)) &&
        (a.restEnergy === undefined ||
          (a.action === "休息" &&
            a.timer > 0 &&
            Number.isFinite(a.restEnergy) &&
            a.restEnergy >= 0 &&
            a.restEnergy <= a.energy)) &&
        (a.rearedSince === undefined ||
          ((int(a.rearedSince) || (!!a.passport && Number.isSafeInteger(a.rearedSince))) && a.rearedSince <= w.time)) &&
        (catalog[a.species].domain !== "飛行" ||
          [a.p, ...a.path].every((p) =>
            ["草地", "食臺"].includes(w.land[p].type) ||
            // validWatch checks the exact route and occupation for each stage.
            (w.watch?.incident?.id===a.id && ["越界","引導","隔離"].includes(w.watch.incident.stage) &&
              (p===w.watch.incident.door||p===w.watch.incident.outside)),
          )) &&
        typeof a.action === "string" &&
        (a.arrivalFrom === undefined || near(a.p, w).includes(a.arrivalFrom)) &&
        (a.mealPortion === undefined ||
          (int(a.mealPortion) &&
            a.mealPortion < 20 &&
            a.action === "進食" &&
            catalog[a.species].domain !== "水生" &&
            w.land[a.p].type === "食臺")) &&
        (a.mealSource === undefined ||
          (catalog[a.species].domain === "水生" &&
            a.action === "進食" &&
            near(a.p, w).includes(a.mealSource) &&
            w.land[a.mealSource].type === "食臺" &&
            w.land[a.mealSource].h === w.land[a.p].h)) &&
        (catalog[a.species].domain !== "水生" ||
          [a.p, ...a.path].every(
            (p) => (w.land[p].type === "池塘" ||
              (w.watch?.incident?.id===a.id&&w.watch.sluice?.door===p&&["越界","引導"].includes(w.watch.incident.stage))) && w.land[p].h === w.land[a.p].h,
          )) &&
        int(a.timer) &&
        (a.waterInjury === undefined || a.health < 100) &&
        (a.weatherInjury === undefined || a.health < 100) &&
        validWeatherInjury(w,a.weatherInjury,w.time) &&
        validWaterInjury(w,a.waterInjury,w.time) &&
        [a.thirst, a.hunger, a.energy, a.health].every(
          (v) => Number.isFinite(v) && v >= 0 && v <= 100,
        ),
    );
  requireValue(validLife(w,ids));
  requireValue(validCanopy(w));
  requireValue(validTreetop(w));
  requireValue(w.nursing === undefined || w.nursing === true);
  requireValue(validFamilies(w) && validMixing(w) && validEnrichment(w) && validClimbs(w));
  const reserved = new Set<number>();
  for (const a of w.animals) {
    if (a.climb?.cross) {
      requireValue(!reserved.has(a.climb.cross.to));
      reserved.add(a.climb.cross.to);
    }
    if (a.passage === undefined) continue;
    const f = a.passage;
    requireValue(
      !!f &&
        catalog[a.species].domain === "飛行" &&
        !a.timer &&
        int(f.length) &&
        f.length >= 2 &&
        f.length <= maxRun &&
        int(f.crossed) &&
        f.crossed < f.length &&
        runway(w, a, new Map()) >= held(a) &&
        validCrest(w, a),
    );
    for (let i = 0; i < held(a); i++) {
      requireValue(!reserved.has(a.path[i]));
      reserved.add(a.path[i]);
    }
  }
  let priorUses = 0;
  for (const tile of w.land) {
    if (tile.priorClinicUses === undefined) continue;
    requireValue(Number.isSafeInteger(tile.priorClinicUses) && tile.priorClinicUses > 0 && tile.type === "驛站");
    priorUses += tile.priorClinicUses;
  }
  if (priorUses) requireValue(!!w.vet && priorUses + (w.vet.clinic?.loads ?? 0) +
    (w.vet.clinic?.bench?.uses ?? 0) + (w.vet.clinic?.hatch?.uses ?? 0) <= w.vet.packs + w.vet.repairs + (w.institute?.incubations ?? 0));
  if (reserved.size) {
    for (const a of w.animals)
      requireValue(
        !reserved.has(a.p) &&
          (a.passage !== undefined || !a.t || !reserved.has(a.path[0])),
      );
    if (w.vet)
      requireValue(
        !reserved.has(w.vet.staff.p) &&
          (!w.vet.staff.t || !reserved.has(w.vet.staff.path?.[0])),
      );
    if (w.depot?.courier)
      requireValue(!reserved.has(w.depot.courier.p) && (!w.depot.courier.t || !reserved.has(w.depot.courier.path?.[0])));
    if (w.keeper)
      requireValue(
        !reserved.has(w.keeper.p) &&
          (!w.keeper.t || !reserved.has(w.keeper.path?.[0])),
      );
  }
  const byId = new Map(w.animals.map((a) => [a.id, a]));
  for (const a of w.animals) {
    for (const e of a.journal ?? []) {
      if (e.kind === "哺乳給" || e.kind === "接受哺乳") {
        const peer = byId.get(e.value) ?? w.life?.records.find(r=>r.animal.id===e.value && r.at>=e.at)?.animal;
        requireValue(!!peer && (e.kind === "哺乳給" ? nursingPair(a,peer,e.at) : nursingPair(peer,a,e.at)));
        continue;
      }
      if (e.kind !== "分食給" && e.kind !== "取用留食") continue;
      const other = byId.get(e.value) ?? w.life?.records.find(r=>r.animal.id===e.value && r.at>=e.at)?.animal;
      requireValue(
        !!other &&
          (e.kind === "分食給"
            ? eligible(a, other, e.at)
            : eligible(other, a, e.at)),
      );
    }
    if (a.contact !== undefined) {
      const b = byId.get(a.contact?.peer);
      requireValue(
        !!b &&
          planarContact(w, a, b) &&
          b.contact?.peer === a.id &&
          b.contact.since === a.contact.since &&
          int(a.contact.since) &&
          a.contact.since > 0 &&
          a.contact.since <= w.time,
      );
    }
    if (a.memory !== undefined) {
      const b = byId.get(a.memory?.peer);
      requireValue(
        !!b &&
          b !== a &&
          b.species === a.species &&
          int(a.memory.at) &&
          a.memory.at <= w.time &&
          int(a.memory.count) &&
          a.memory.count > 0 &&
          a.memory.count * recognitionTicks <= a.memory.at,
      );
    }
  }
  for (const g of w.guests)
    requireValue(
      (g.glimpse === undefined ||
        (g.phase === 0 &&
          g.goal === g.p &&
          w.land[g.p]?.type === "觀景臺" &&
          w.land[g.p].queue?.[0] === g.id &&
          w.land[g.p].service > 0 &&
          w.land[g.p].service < serviceRules.觀景臺.ticks &&
          validObservation(g.glimpse, w.time, byId) &&
          g.glimpse.at > w.time - w.land[g.p].service &&
          g.glimpse.at >= (w.land[g.p].lastView?.at ?? 0) &&
          byId.get(g.glimpse.subject)?.species !== g.seen)) &&
        (g.visit === undefined || validVisit(g.visit, w.time)) &&
        cell(g.goal) && w.land[g.goal].type !== "員工道" &&
        validWalk(g,w) &&
        (g.redirected === undefined ||
          (g.redirected === true && g.phase === 1)) &&
        (g.interest === undefined || Object.hasOwn(catalog, g.interest)) &&
        (g.firstDeck === undefined || cell(g.firstDeck)) &&
        (g.seen === undefined ||
          (g.firstDeck !== undefined && Object.hasOwn(catalog, g.seen))) &&
        int(g.phase) &&
        g.phase <= 2 &&
        int(g.wait) &&
        (g.teaOffer===undefined || (!!g.teaOffer && cell(g.teaOffer.p) && [8,12].includes(g.teaOffer.cap))) &&
        int(g.budget),
    );
  const queued = new Set<number>();

  const heldFor = new Set<number>();
  w.land.forEach((c, p) => {
    if (c.share !== undefined) {
      const s = c.share,
        parent = byId.get(s?.parent),
        child = byId.get(s?.child);
      requireValue(
        c.type === "食臺" &&
          c.stock > 0 &&
          c.stock <= familySlot &&
          !!parent &&
          !!child &&
          int(s.at) &&
          s.at <= w.time &&
          w.time - s.at < shelfLife &&
          eligible(parent, child, s.at) &&
          eligible(parent, child, w.time) &&
          !heldFor.has(s.child),
      );
      heldFor.add(s.child);
    }
    requireValue(
      Object.hasOwn(price, c.type) &&
        validSurface(c.type,c.surface) && validBush(c.type,c.bush) &&
        (c.clearedOak === undefined || (c.clearedOak === true && !!nativeOak(p))) &&
        (c.wood === undefined || (c.type === "林木" && isWood(c.wood))) &&
        (c.type!=="員工道" || (!c.service && !c.stock && !c.queue?.length)) &&
        (c.naturalPond === undefined ||
          (c.naturalPond === true &&
            c.type === "池塘" &&
            (!!w.expedition || !!w.district?.id))) &&
        (p === gate || c.type !== "入口") &&
        Number.isInteger(c.h) &&
        Math.abs(c.h) <= 3 &&
        int(c.service) &&
        (c.sightings === undefined ||
          (c.type === "觀景臺" &&
            int(c.sightings) &&
            c.sightings <= w.views)) &&
        (c.lastView === undefined ||
          (!!c.sightings && validObservation(c.lastView, w.time, byId))) &&
        (c.lastPair === undefined ||
          ((c.sightings ?? 0) >= 2 &&
            !!c.lastView &&
            c.lastView.peer === undefined &&
            validObservation(c.lastPair, w.time, byId) &&
            c.lastPair.peer !== undefined &&
            // Two interests may select different species at handoff. If
            // the incoming visitor saw nothing later, both timestamps
            // coincide, but their full service must have elapsed.
            (c.lastPair.at < c.lastView.at ||
              (c.lastPair.at === c.lastView.at &&
                w.time - c.lastView.at >= serviceRules.觀景臺.ticks - 1 &&
                byId.get(c.lastPair.subject)?.species !==
                  byId.get(c.lastView.subject)?.species)))) &&
        (c.cups === undefined || (c.type === "茶屋" && int(c.cups))) &&
        int(c.stock) &&
        c.stock <= 20 &&
        Array.isArray(c.queue) &&
        c.queue.length <= 6,
    );

    for (const id of c.queue) {
      requireValue(
        !queued.has(id) &&
          w.guests.some((g) => g.id === id && g.goal === p && g.p === p),
      );
      queued.add(id);
    }
  });
  requireValue(validTea(w));
  const k = w.keeper;
  if (k !== null) {
    const station = (p: number | null) =>
      p === null ||
      (cell(p) && ["食臺", "茶屋", "驛站", "禮品店"].includes(w.land[p].type));
    if (Object.hasOwn(k, "backlog")) {
      const rest = k.backlog;
      requireValue(
        Array.isArray(rest) &&
          rest.length < w.land.length &&
          k.requested !== null &&
          new Set(rest).size === rest.length &&
          rest.every(
            (p) => p !== null && station(p) && p !== k.job && p !== k.requested,
          ),
      );
    }
    requireValue(
      k.id === -1 &&
        cell(k.p) &&
        keeperWay(w, w.land[k.p].type) &&
        validCart(w,k) &&
        Number.isFinite(k.t) &&
        k.t >= 0 &&
        k.t < 1 &&
        Array.isArray(k.path) &&
        k.path.length < w.land.length &&
        (!k.t || k.path.length > 0) &&
        k.path.every(
          (d, i) =>
            cell(d) &&
            keeperWay(w, w.land[d].type) &&
            links(w, i ? k.path[i - 1] : k.p).includes(d),
        ) &&
        station(k.job) &&
        station(k.requested) &&
        (k.job === null || k.job !== k.requested) &&
        (w.staff || (k.job === null && k.requested === null)) &&
        int(k.delivered) &&
        int(k.work) &&
        k.work < unloadTicks(w) &&
        (!k.work ||
          (k.job !== null &&
            receivingEdges(w, k.job).includes(k.p) &&
            !k.path.length)) &&
        typeof k.status === "string" &&
        k.status.length <= 64 &&
        !!route(w, k.p, true, (d) => d === gate, (t)=>keeperWay(w,t)),
    );
  } else requireValue(!w.staff);
  requireValue(validInstitute(w));
  requireValue(validResearch(w));
  requireValue(validOutings(w));
  requireValue(validDay(w));
  requireValue(validCampaign(w));
  requireValue(validTraining(w));
  requireValue(validClimate(w) && validHazards(w));
  requireValue(validUtilities(w));
  requireValue(validShelters(w));
  requireValue(validWatch(w));
  requireValue(validIncidents(w));
  requireValue(validTrends(w));
  requireValue(validVet(w));
  requireValue(validPersonnel(w));
  requireValue(validSociety(w)&&validStudy(w));
  requireValue(validSound(w));
  requireValue(validWorkzones(w));
  requireValue(validSkills(w));
  requireValue(validRetail(w));
  requireValue(validCleaning(w));
  requireValue(validGuide(w));
  requireValue(validInns(w));
  requireValue(validAmenities(w));
  requireValue(validShifts(w));
  requireValue(validDrainage(w));
  requireValue(crewExit(w));
  requireValue(validFunding(w));
  requireValue(validTransport(w));
  requireValue(validCable(w));
  requireValue(validBoat(w));
  requireValue(validDepot(w) && validPantry(w));
  requireValue(validBalloon(w));
  requireValue(validWorkshop(w));
  requireValue(validBridges(w));
  if (child) requireValue(w.peers === undefined);
  else {
    if (w.peers !== undefined) {
      requireValue(
        Array.isArray(w.peers) && w.peers.length > 0 && w.peers.length <= 3,
      );
      w.peers = w.peers.map(
        (world) =>
          parse(JSON.stringify({ world, date: data.date }), true).world,
      );
    }
    requireValue(validGroup(w) && validPassports([w,...(w.peers??[])]));
  }
  // Older parks could save a reciprocal contact during a fly-by.
  // Validate both sides before clearing only the transient interaction.
  for (const a of w.animals) {
    if (a.contact && inFlight(w, a)) {
      delete byId.get(a.contact.peer)!.contact;
      delete a.contact;
    }
  }
  return data;
}
