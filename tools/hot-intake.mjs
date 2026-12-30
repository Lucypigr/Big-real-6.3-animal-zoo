import { resolve } from "node:path";
const root = resolve(process.argv[2] || ".") + "/src/";
const { catalog } = await import(root + "fauna.ts");
const { demo, tick } = await import(root + "world.ts");
const { decode } = await import(root + "archive.ts");
for (const species of Object.keys(catalog)) {
  let w = demo(species);
  w.climate = { version: 1, region: 4, seed: 3 };
  let low = 100;
  for (let i = 0; i < 420; i++) {
    tick(w);
    for (const a of w.animals) low = Math.min(low, a.health);
    if (i === 100)
      w = decode(JSON.stringify({ world: w, date: "2026-12-31" })).world;
  }
  console.log(
    JSON.stringify({ species, low: +low.toFixed(1), count: w.animals.length }),
  );
}
