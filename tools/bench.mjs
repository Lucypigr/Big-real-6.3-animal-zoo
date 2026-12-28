import { demo, tick, edit, N } from "../src/world.ts";
for (const [animals, visitors] of [
  [24, 150],
  [150, 1000],
  [300, 3000],
]) {
  const w = demo();
  while (w.guests.length === 0) tick(w);
  w.open = false;
  const a = w.animals[0],
    g = w.guests[0];
  while (w.animals.length < animals)
    w.animals.push({
      ...structuredClone(a),
      id: w.next++,
      p:
        5 +
        Math.floor(w.animals.length % 6) +
        (5 + (Math.floor(w.animals.length / 6) % 6)) * N,
    });
  while (w.guests.length < visitors)
    w.guests.push({ ...structuredClone(g), id: w.next++ });
  const times = [];
  for (let i = 0; i < 100; i++) {
    const start = performance.now();
    tick(w);
    times.push(performance.now() - start);
  }
  console.log({
    animals,
    visitors,
    remaining: w.guests.length,
    p95: times.sort((a, b) => a - b)[94],
    heap: process.memoryUsage().heapUsed,
  });
}
