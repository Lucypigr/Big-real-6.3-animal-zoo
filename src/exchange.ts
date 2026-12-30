import { type Challenge, validateChallenge } from "./customChallenge.ts";
import { decode } from "./archive.ts";
import { catalog, type World } from "./world.ts";
import { chapters, regions } from "./expedition.ts";
import { newPark } from "./regions.ts";

import { fits } from "./storage.ts";
const stamp = "biosphere.exchange";
const modes = ["完整園區", "挑戰情境"] as const;
export type Format = (typeof modes)[number];
export type Scenario = {
  custom?: Challenge;
  stage: number;
  region: number;
  seed: number;
};
type Document = {
  format: typeof stamp;
  version: 1;
  title: string;
  author: string;
  date: string;
  kind: Format;
  species: string[];
  data: Scenario | { world: World };
};
function label(raw: unknown, max: number) {
  if (
    typeof raw !== "string" ||
    !raw.trim() ||
    raw.length > max ||
    /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(raw)
  )
    throw Error("名稱或署名格式不符");
  return raw.trim();
}
function exact(v: unknown, keys: string[]) {
  if (
    !v ||
    typeof v !== "object" ||
    Array.isArray(v) ||
    Object.keys(v).length !== keys.length ||
    keys.some((k) => !Object.hasOwn(v, k))
  )
    throw Error("交換資料欄位不符");
}
function dependencies(w: World) {
  return [
    ...new Set(
      [w, ...(w.peers ?? [])].flatMap((p) => [
        ...p.animals.map((a) => a.species),
        ...(p.institute?.cases ?? []).map((c) => c.species),
        ...(p.institute?.current ? [p.institute.current.species] : []),
        ...(p.institute?.exhibition ? [p.institute.exhibition] : []),
        ...p.guests.flatMap((g) => (g.interest ? [g.interest] : [])),
      ]),
    ),
  ].sort();
}
function bounded(raw: string) {
  if (!fits(raw)) throw Error("交換檔超過 3 MB");
}
// Offline checksum for accidental damage only. It does not authenticate authors.
function checksum(s: string) {
  let v = 0xffffffff;
  for (const b of new TextEncoder().encode(s)) {
    v ^= b;
    for (let i = 0; i < 8; i++) v = (v >>> 1) ^ (v & 1 ? 0xedb88320 : 0);
  }
  return ((v ^ 0xffffffff) >>> 0).toString(16).padStart(8, "0");
}
export function exchange(
  w: World,
  title: string,
  author: string,
  scenario?: Scenario,
) {
  const meta: Document = {
    format: stamp,
    version: 1,
    title: label(title, 40),
    author: label(author, 24),
    date: new Date().toISOString(),
    kind: scenario ? "挑戰情境" : "完整園區",
    species: scenario ? [] : dependencies(w),
    data: scenario ?? { world: w },
  };
  const raw = JSON.stringify({
    ...meta,
    checksum: checksum(JSON.stringify(meta)),
  });
  unpack(raw);
  return raw;
}
export function unpack(raw: string) {
  bounded(raw);
  const doc = JSON.parse(raw);
  exact(doc, [
    "format",
    "version",
    "title",
    "author",
    "date",
    "kind",
    "species",
    "data",
    "checksum",
  ]);
  const { checksum: sum, ...m } = doc;
  if (m.format !== stamp || m.version !== 1 || !modes.includes(m.kind))
    throw Error("交換檔類型或版本不相容");
  if (typeof sum !== "string" || sum !== checksum(JSON.stringify(m)))
    throw Error("校驗失敗，請重新取得完整檔案");
  const title = label(m.title, 40),
    author = label(m.author, 24);
  if (typeof m.date !== "string" || !Number.isFinite(Date.parse(m.date)))
    throw Error("日期無效");
  if (
    !Array.isArray(m.species) ||
    m.species.some(
      (s: unknown) => typeof s !== "string" || !Object.hasOwn(catalog, s),
    )
  )
    throw Error("需要此版本尚未支援的物種");
  const head =
    title +
    " · " +
    author +
    "（自填署名）\n" +
    m.kind +
    " v1 · " +
    new Date(m.date).toLocaleDateString("zh-TW", { timeZone: "Asia/Taipei" }) +
    "\n";
  if (m.kind === "挑戰情境") {
    const custom = m.data?.custom;
    exact(m.data, [
      "stage",
      "region",
      "seed",
      ...(custom !== undefined ? ["custom"] : []),
    ]);
    if (custom !== undefined) validateChallenge(custom);
    if (m.species.length) throw Error("情境不應帶入動物");
    const { stage, region, seed } = m.data as Scenario;
    const world = newPark("挑戰", stage, region, seed, [], [], 0, custom);
    return {
      world,
      info:
        head +
        (custom
          ? "自訂任務 · " +
            custom.seconds +
            " 秒\n" +
            world
              .expedition!.custom!.goals.map(([k, n]) => k + " " + n)
              .join("、")
          : chapters[stage][0]) +
        " · " +
        regions[region] +
        " · 種子 " +
        seed +
        "\n從空地開始挑戰，分數獨立計算。",
    };
  }
  exact(m.data, ["world"]);
  const { world } = decode(
    JSON.stringify({ world: m.data.world, date: m.date }),
  );
  if (JSON.stringify(dependencies(world)) !== JSON.stringify(m.species))
    throw Error("物種清單與園區不符");
  return {
    world,
    info:
      head +
      (1 + (world.peers?.length ?? 0)) +
      " 園 · 共 " +
      m.species.length +
      " 種依賴 · 使用中園區 " +
      world.animals.length +
      " 隻、$" +
      world.cash,
  };
}
