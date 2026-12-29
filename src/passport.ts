import { lifespan, pedigree, windowTicks, type Origin } from "./lifetime.ts";
import { matches } from "./traits.ts";
import type { World, Species } from "./world.ts";
import { catalog } from "./fauna.ts";
import { validJournal } from "./journal.ts";
import { sex } from "./family.ts";
type Animal = World["animals"][number];
// Park clocks stop independently. Keep the original local seed and birth
// tick for inherited appearance, even when the arrival park is much younger.
export type Passport = {
  park: number;
  number: number;
  born?: number;
  hop: number;
};
export type Departure = {
  id: number;
  memorial?: Origin;
  to: number;
  next: number;
  at: number;
  arrival: number;
  species: Species;
  sex: ReturnType<typeof sex>;
  passport?: Passport;
  rearedSince?: number;
  adultSince?: number;
  parents?: Animal["parents"];
  journal?: Animal["journal"];
};
export function identity(a: Animal, park: number): Passport {
  return (
    a.passport ?? {
      park,
      number: a.id,
      hop: 0,
      ...(a.rearedSince === undefined ? {} : { born: a.rearedSince }),
    }
  );
}
const nat = (n: number) => Number.isSafeInteger(n) && n >= 0;
function sameRecord(a: Origin, b: Origin) {
  return (
    a.park === b.park &&
    a.id === b.id &&
    a.at === b.at &&
    a.reason === b.reason &&
    a.criticalSince === b.criticalSince
  );
}
function original(r: Departure, park: number) {
  const m = r.memorial!;
  if (
    m.id !== r.id ||
    m.park !== park ||
    !nat(m.at) ||
    m.at < windowTicks ||
    m.at > r.at ||
    (r.adultSince ?? r.rearedSince ?? 0) > m.at ||
    !validJournal(r, m.at, catalog[r.species].domain === "水生")
  )
    return false;
  if (m.reason === "病危")
    return nat(m.criticalSince!) && m.criticalSince! + windowTicks <= m.at;
  return (
    m.reason === "高齡" &&
    m.criticalSince === undefined &&
    lifespan(r) <= m.at
  );
}
export function validPassports(parks: World[]) {
  // Match both ends of every move, including subsequent moves and returns.
  const arrivals = new Map<string, Departure>();
  const senders = new Map<Departure, number>();
  const registry = new Map<string, Animal | Departure>();
  const key = (park: number, id: number) => park + "/" + id;
  for (const w of parks) {
    const d = w.district;
    if (!d) {
      if (pedigree(w).some((a) => a.passport !== undefined)) return false;
      continue;
    }
    if (d.departures !== undefined && !Array.isArray(d.departures))
      return false;
    const guests = new Set(w.guests.map((g) => g.id));
    for (const a of pedigree(w)) registry.set(key(d.id, a.id), a);
    for (const r of d.departures ?? []) {
      if (
        !r ||
        !nat(r.id) ||
        !r.id ||
        r.id >= w.next ||
        guests.has(r.id) ||
        registry.has(key(d.id, r.id)) ||
        !nat(r.at) ||
        r.at > w.time ||
        !nat(r.arrival) ||
        !nat(r.next) ||
        !r.next ||
        !nat(r.to) ||
        r.to === d.id ||
        r.to >= parks.length ||
        !Object.hasOwn(catalog, r.species) ||
        !["雌", "雄"].includes(r.sex)
      )
        return false;
      if (r.rearedSince !== undefined && r.adultSince !== undefined)
        return false;
      const since = r.rearedSince ?? r.adultSince;
      if (
        since !== undefined &&
        (!Number.isSafeInteger(since) ||
          since > r.at ||
          (!r.passport && since < 0))
      )
        return false;
      if (!validJournal(r, r.at, catalog[r.species].domain === "水生"))
        return false;
      const destination = key(r.to, r.next);
      if (arrivals.has(destination)) return false;
      senders.set(r, d.id);
      arrivals.set(destination, r);
      registry.set(key(d.id, r.id), r);
    }
  }
  for (const [k, a] of registry) {
    const local = +k.split("/")[0];
    const owner = parks.find((w) => w.district?.id === local)!;
    const outbound = "arrival" in a;
    const record = outbound
      ? undefined
      : owner.life?.records.find((m) => m.animal.id === a.id);
    const link = outbound ? a.memorial : record?.origin;
    const r = arrivals.get(k),
      tag = a.passport;
    // A memorial chain must begin at the original record, can only continue
    // as a memorial, and ends at exactly one current family registry.
    if (r?.memorial !== undefined) {
      if (
        !r.memorial ||
        !link ||
        !sameRecord(r.memorial, link) ||
        a.journal !== undefined ||
        (!outbound && record?.at !== r.arrival)
      )
        return false;
    } else if (link !== undefined) {
      if (
        !outbound ||
        !link ||
        !original(a, local) ||
        (r && link.at < r.arrival)
      )
        return false;
    }
    if (!r) {
      if (tag !== undefined) return false;
      continue;
    }
    if (
      !tag ||
      !nat(tag.hop) ||
      tag.hop < 1 ||
      !nat(tag.park) ||
      !nat(tag.number) ||
      !tag.number ||
      tag.park >= parks.length ||
      tag.hop !== (r.passport?.hop ?? 0) + 1 ||
      r.arrival > ("arrival" in a ? a.at : (record?.at ?? owner.time)) ||
      r.species !== a.species ||
      r.sex !== sex(a as Animal)
    )
      return false;
    const source = registry.get(key(tag.park, tag.number));
    if (
      !source ||
      source.passport ||
      source.species !== a.species ||
      tag.born !== source.rearedSince
    )
      return false;
    if (
      r.passport
        ? r.passport.park !== tag.park || r.passport.number !== tag.number
        : r !== source
    )
      return false;
    for (const field of ["rearedSince", "adultSince"] as const) {
      const from = r[field];
      if (
        from === undefined
          ? a[field] !== undefined &&
            !(field === "adultSince" && a[field]! >= r.arrival)
          : a[field] !== from + r.arrival - r.at
      )
        return false;
    }
    if (!!a.parents !== !!r.parents) return false;
    if (a.parents && r.parents) {
      if (
        a.parents.vigor !== r.parents.vigor ||
        !!a.parents.traits !== !!r.parents.traits ||
        (r.parents.traits && !matches(r.parents.traits, a.parents.traits!))
      )
        return false;
      for (const role of ["dam", "sire"] as const) {
        const parent = arrivals.get(key(local, a.parents[role]));
        if (
          !parent ||
          senders.get(parent) !== senders.get(r) ||
          parent.id !== r.parents[role] ||
          parent.at !== r.at ||
          parent.arrival !== r.arrival
        )
          return false;
      }
    }
  }
  for (const k of arrivals.keys()) if (!registry.has(k)) return false;
  return true;
}
