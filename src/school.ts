import type salmonids from "./salmonids.json";
type Name = keyof typeof salmonids;
// Every build profile must have a matching playable life history and habitat.
// These are gameplay units, not husbandry advice.
type Entry = {
  parr: {
    count: number;
    width: number;
    height: number;
    ink: number;
    center: number;
    tilt: number;
  };
  nursery: {
    minutes: number;
    size: number;
    head: number;
    tail: number;
    appetite: number;
    fin: number;
    dorsal: number;
  };
  care: [string, string];
  bank: [string, string, number, number];
  soil: [string, string];
  incubation: number;
  space: { area: number; line: number; pool: number; social: boolean };
  grass: [number, number, number, number, number];
  coats: [string, string, string];
};
const school: Record<Name, Entry> = {
  虹鱒: {
    parr: {
      count: 10,
      width: 0.34,
      height: 0.056,
      ink: 0.66,
      center: 0.004,
      tilt: 0.073,
    },
    nursery: {
      minutes: 10,
      size: 0.51,
      head: 0.14,
      tail: -0.07,
      appetite: 0.16,
      fin: 0.1,
      dorsal: 0.15,
    },
    care: ["肉食 · 水生昆蟲與小魚", "食臺要貼著同高度池岸，避免魚群繞遠路。"],
    bank: ["#568259", "#787975", 0.47, 0.7],
    soil: ["169,213,173", "175,191,218"],
    incubation: 24,
    space: { area: 3, line: 3, pool: 0, social: false },
    grass: [131, 160, 95, 0.2, 0.23],
    coats: ["銀粉", "赤銅", "青背"],
  },
  北極紅點鮭: {
    parr: {
      count: 8,
      width: 0.4,
      height: 0.069,
      ink: 0.74,
      center: -0.009,
      tilt: -0.055,
    },
    nursery: {
      minutes: 14,
      size: 0.48,
      head: 0.16,
      tail: -0.1,
      appetite: 0.15,
      fin: 0.11,
      dorsal: 0.12,
    },
    care: ["肉食 · 甲殼類與小魚", "連通水面，讓魚群能從休息區游回食臺。"],
    bank: ["#739281", "#818994", 0.33, 0.96],
    soil: ["167,205,235", "184,213,167"],
    incubation: 26,
    space: { area: 4, line: 3, pool: 0, social: false },
    grass: [139, 173, 127, 0.16, 0.28],
    coats: ["灰藍", "橙腹", "深海藍"],
  },
  北極茴魚: {
    parr: {
      count: 11,
      width: 0.29,
      height: 0.041,
      ink: 0.54,
      center: -0.004,
      tilt: 0.11,
    },
    nursery: {
      minutes: 11,
      size: 0.49,
      head: 0.15,
      tail: -0.08,
      appetite: 0.17,
      fin: 0.12,
      dorsal: 0.37,
    },
    care: ["肉食 · 水生昆蟲與落水昆蟲", "維持連通水道，食臺要緊鄰同高水面。"],
    bank: ["#507470", "#888376", 0.41, 0.84],
    soil: ["165,200,220", "190,178,143"],
    incubation: 22,
    space: { area: 4, line: 3, pool: 0, social: false },
    grass: [123, 157, 146, 0.19, 0.26],
    coats: ["鎏金", "琥珀", "霜藍"],
  },
};
export function stock<K extends keyof Entry>(field: K) {
  const values = {} as Record<Name, Entry[K]>;
  for (const name of Object.keys(school) as Name[])
    values[name] = school[name][field];
  return values;
}
export function isSalmonid(name: string): name is Name {
  return Object.hasOwn(school, name);
}
