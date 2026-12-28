export const N = 15,
  gate = 7;
export const price = {
  草地: 0,
  步道: 20,
  圍欄: 45,
  池塘: 80,
  食臺: 90,
  觀景臺: 150,
  茶屋: 280,
  入口: 0,
  林木: 55,
};
export type Tile = keyof typeof price;
export const serviceRules = {
  觀景臺: { limit: 6, ticks: 36, fee: 0, requiresStock: false },
  茶屋: { limit: 6, ticks: 36, fee: 12, requiresStock: true },
};
const service = (tile: Tile) =>
  tile === "觀景臺" || tile === "茶屋" ? serviceRules[tile] : undefined;
export const catalog = {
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
export type Species = keyof typeof catalog;
const isSpecies = (s: string): s is Species => Object.hasOwn(catalog, s);
type Mobile = { id: number; p: number; path: number[]; t: number };
type Animal = Mobile & {
  species: keyof typeof catalog;
  arrivalFrom?: number;
  mealSource?: number;
  hunger: number;
  thirst: number;
  energy: number;
  health: number;
  action: string;
  timer: number;
};
type Guest = Mobile & {
  phase: number;
  goal: number;
  budget: number;
  wait: number;
};
export function fresh() {
  const land = Array.from({ length: N * N }, (_, p) => ({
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
    cash: 6000,
    spent: 0,
    sales: 0,
    tickets: 0,
    views: 0,
    staff: false,
    open: false,
  };
}
export type World = ReturnType<typeof fresh>;
export const x = (p: number) => p % N,
  z = (p: number) => Math.floor(p / N);
export function near(p: number) {
  return [p - 1, p + 1, p - N, p + N].filter(
    (d) => d >= 0 && d < N * N && Math.abs(x(p) - x(d)) <= 1,
  );
}
const publicWay = (t: Tile) => ["入口", "步道", "茶屋", "觀景臺"].includes(t);
const habitat = (t: Tile) => ["草地", "池塘", "食臺"].includes(t);
// Each 5 x 5 region owns its outgoing arcs. A height or building change
// can affect only the edited cell and the neighbouring regions touching it.
const regions = new WeakMap<World, Map<number, Map<number, number[]>>>();
const zone = (p: number) => Math.floor(x(p) / 5) + 3 * Math.floor(z(p) / 5);
function links(w: World, p: number) {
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
  const edges = near(p).filter((n) => Math.abs(w.land[n].h - w.land[p].h) <= 1);
  graph.set(p, edges);
  return edges;
}
function invalidate(w: World, p: number) {
  const graph = regions.get(w);
  if (graph) for (const d of [p, ...near(p)]) graph.delete(zone(d));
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
export function edit(w: World, p: number, tool: Tool) {
  const c = w.land[p];
  if (!c || p === gate) return "請選入口以外的園地";
  const cost = isSpecies(tool)
    ? catalog[tool].cost
    : tool === "補料"
      ? 35
      : tool === "治療"
        ? 75
        : tool in price
          ? price[tool as Tile]
          : 10;
  if (w.cash < cost) return "資金不足";
  if (isSpecies(tool)) {
    if (!habitat(c.type) || w.animals.some((a) => a.p === p || a.path[0] === p))
      return "請選空曠棲地";
    if (catalog[tool].domain === "水生" && !swimmable(w, p, true))
      return "請擴建同高相連的池塘，至少留一格空水道";
    if (c.type === "池塘" && catalog[tool].domain === "陸地")
      return "陸生物種請放在岸上";
    const other = new Set(
      w.animals.filter((a) => a.species !== tool).map((a) => a.p),
    );
    if (other.size && route(w, p, true, (d) => other.has(d)))
      return "請用圍欄分隔不同物種";
    w.animals.push({
      id: w.next++,
      species: tool,
      p,
      path: [],
      t: 0,
      hunger: 64,
      thirst: catalog[tool].domain === "水生" ? 0 : 55,
      health: 100,
      energy: 74,
      timer: 0,
      action: "適應",
    });
  } else if (tool === "補料") {
    if (!["食臺", "茶屋"].includes(c.type) || c.stock > 10)
      return "請點庫存不超過 10 的食臺或茶屋";
    c.stock += 10;
  } else if (tool === "治療") {
    const a = w.animals.find((a) => a.p === p);
    if (!a || a.health >= 100) return "請選健康受損的動物";
    a.health = 100;
  } else {
    if (
      w.animals.some(
        (a) => a.p === p || a.path[0] === p || a.mealSource === p,
      ) ||
      w.guests.some((g) => g.p === p || g.path[0] === p || g.goal === p)
    )
      return "使用中，請稍後操作";
    const old = structuredClone(c);
    if (tool === "升高" || tool === "降低") {
      if (c.type !== "草地" || Math.abs(c.h + (tool === "升高" ? 1 : -1)) > 3)
        return "僅可調整空地，限三階";
      c.h += tool === "升高" ? 1 : -1;
    } else {
      if (tool !== "拆除" && c.type !== "草地") return "請先拆除原設施";
      if (tool === "拆除" && c.type === "草地") return "此處沒有設施";
      c.type = tool === "拆除" ? "草地" : tool;
      c.stock = ["食臺", "茶屋"].includes(c.type) ? 10 : 0;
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
      return "請為錦鯉保留相連水域";
    }
    if (habitat(c.type) && new Set(w.animals.map((a) => a.species)).size > 1) {
      const occupied = new Map(w.animals.map((a) => [a.p, a.species]));
      if (
        w.animals.some((a) =>
          route(
            w,
            a.p,
            true,
            (d) => occupied.has(d) && occupied.get(d) !== a.species,
          ),
        )
      ) {
        Object.assign(c, old);
        invalidate(w, p);
        return "請保留不同物種間的隔離";
      }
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
      publicWay(old.type) &&
      w.land.some(
        (l, i) => publicWay(l.type) && !route(w, i, false, (d) => d === gate),
      )
    ) {
      Object.assign(c, old);
      invalidate(w, p);
      return "道路必須連通入口";
    }
    for (const a of [...w.animals, ...w.guests])
      if (a.path.includes(p)) a.path = a.path.slice(0, 1);
  }
  pay(w, cost);
  return "";
}
function move(a: Mobile, speed: number) {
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
      for (const n of near(d)) {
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
export function tick(w: World) {
  w.time++;
  const occupied = new Map<number, number>();
  for (const a of w.animals) {
    occupied.set(a.p, a.id);
    if (a.t > 0) occupied.set(a.path[0], a.id);
  }
  if (w.time % 100 === 0) {
    pay(w, w.land.filter((l) => l.type !== "草地").length + (w.staff ? 20 : 0));
    if (w.staff)
      for (const c of w.land)
        if (["茶屋", "食臺"].includes(c.type) && c.stock <= 2 && w.cash >= 35) {
          c.stock += 10;
          pay(w, 35);
        }
  }
  // A queue is shared by all cells of one connected pond for this tick.
  // Paths that avoid moving bodies are still evaluated per swimmer.
  let queues: Map<number, { capacity: number; queue: Animal[] }> | undefined;
  // Advance all hunger clocks before comparing swimmers in one queue.
  for (const a of w.animals) {
    a.hunger = Math.min(100, a.hunger + 0.09);
  }
  for (const a of w.animals) {
    const fish = catalog[a.species].domain === "水生";
    a.thirst = fish ? 0 : Math.min(100, a.thirst + 0.12);
    if (Math.max(a.hunger, a.thirst) > 90)
      a.health = Math.max(0, a.health - 0.1);
    if (a.timer > 0) {
      a.timer--;
      if (!fish || a.action !== "進食" || a.timer > 0) continue;
    }
    delete a.mealSource;
    const landOnly = catalog[a.species].domain === "陸地";
    const allowed = (t: Tile, p: number) =>
      fish
        ? t === "池塘" && w.land[p].h === w.land[a.p].h
        : habitat(t) && (!landOnly || t !== "池塘");
    const food = (p: number) =>
      fish
        ? near(p).find(
            (n) =>
              w.land[n].h === w.land[p].h &&
              w.land[n].type === "食臺" &&
              w.land[n].stock > 0,
          )
        : w.land[p].type === "食臺" && w.land[p].stock > 0
          ? p
          : undefined;
    const drink = (p: number) =>
      landOnly
        ? near(p).some(
            (n) =>
              w.land[n].type === "池塘" &&
              Math.abs(w.land[n].h - w.land[p].h) <= 1,
          )
        : w.land[p].type === "池塘";
    if (a.path.length && a.t === 0) {
      const dest = a.path[0];
      if (occupied.has(dest)) {
        if (fish && a.action === "覓食") {
          a.path = [];
          a.action = "等候餵食";
          continue;
        }
        const spare = near(a.p).find(
          (d) =>
            allowed(w.land[d].type, d) &&
            !occupied.has(d) &&
            Math.abs(w.land[d].h - w.land[a.p].h) <= 1,
        );
        a.path = spare === undefined ? [] : [spare];
        a.action = "避讓";
        continue;
      }
      occupied.set(dest, a.id);
    }
    const before = a.p;
    if (move(a, catalog[a.species].speed / 10)) {
      if (before !== a.p) {
        a.arrivalFrom = before;
        if (fish) queues?.clear();
      }
      a.energy = Math.max(0, a.energy - 0.12);
      if (!fish || a.path.length || a.hunger < 45 || food(a.p) === undefined)
        continue;
    }
    const c = w.land[a.p];
    const meal = food(a.p);
    if (a.hunger >= 45 && meal !== undefined) {
      w.land[meal].stock--;
      queues?.clear();
      if (fish) a.mealSource = meal;
      a.hunger = 0;
      a.action = "進食";
      a.timer = 35;
      continue;
    }
    if (fish) {
      // Queue behind a busy feeding lane. Keep one egress free for the
      // fish already eating. Use an alternate bank if it is reachable.
      const clear = (p: number) =>
        allowed(w.land[p].type, p) && !occupied.has(p);
      const feeding = (p: number) => food(p) !== undefined;
      const next = route(w, a.p, true, feeding, allowed);
      const lane = meal !== undefined ? a.p : next?.at(-1);
      const swimmers = near(a.p).filter(clear);
      if (lane !== undefined && next) {
        queues ??= new Map();
        let bank = queues.get(a.p);
        if (!bank) {
          const pond = pondAccess(w, a.p);
          // Allow four cells of travel before feeding becomes due.
          const joinAt = Math.floor(
            45 - 4 * Math.ceil(10 / catalog.錦鯉.speed) * 0.09,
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
          const members = w.animals.filter(
            (b) =>
              pond.cells.has(b.p) &&
              catalog[b.species].domain === "水生" &&
              b.hunger >= joinAt,
          );
          members.sort(
            (u, v) =>
              v.hunger - u.hunger ||
              distance(u.p) - distance(v.p) ||
              u.id - v.id,
          );
          bank = { capacity: pond.stations.size, queue: members };
          for (const p of pond.cells) queues.set(p, bank);
        }
        const { queue, capacity } = bank;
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
        if (meal !== undefined || queue.length) {
          const leader = queue[0];
          const block = leader
            ? route(w, leader.p, true, feeding, allowed)
            : [];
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
                !feeding(p) && !block?.includes(p) && !near(lane).includes(p),
            ) ??
            swimmers.find(
              (p) => !feeding(p) && (!next.length || !block?.includes(p)),
            );
          if (
            away !== undefined &&
            (next.length <= 1 || block?.includes(a.p))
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
    if (a.thirst >= 40 && drink(a.p)) {
      a.thirst = 0;
      a.action = "飲水";
      a.timer = 30;
      continue;
    }
    if (a.energy < 20) {
      a.energy = 100;
      a.timer = 70;
      a.action = "休息";
      continue;
    }
    const choices: [number, string, (p: number) => boolean][] = [
      [fish ? -1 : a.hunger - 45, "覓食", (p) => food(p) !== undefined],
      [a.thirst - 40, "找水", drink],
      [
        random(w) < 0.3 ? 0 : -1,
        "社交",
        (p) => near(p).some((n) => occupied.has(n) && occupied.get(n) !== a.id),
      ],
    ];
    a.action = "巡遊";
    for (const [value, label, match] of choices.sort((a, b) => b[0] - a[0])) {
      if (value < 0) continue;
      const path = route(
        w,
        a.p,
        true,
        match,
        fish
          ? (t, p) => allowed(t, p) && !occupied.has(p) && food(p) === undefined
          : allowed,
      );
      if (path) {
        a.action = label;
        a.path = path;
        if (!path.length) a.timer = 40;
        break;
      }
    }
    if (a.action === "巡遊") {
      const options = near(a.p).filter(
        (d) =>
          allowed(w.land[d].type, d) &&
          Math.abs(w.land[d].h - c.h) <= 1 &&
          !occupied.has(d),
      );
      const free = fish
        ? options.filter((d) => food(d) === undefined)
        : options;
      const pool = free.length ? free : options;
      if (pool.length) a.path = [pool[Math.floor(random(w) * pool.length)]];
      else a.action = "受困";
    }
  }
  // Sight uses actual locations, never reserved future cells.
  const present = new Set(w.animals.map((a) => a.p));
  const visible = (p: number) => {
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++)
        if (
          i * i + j * j <= 10 &&
          x(p) + i >= 0 &&
          x(p) + i < N &&
          present.has(p + i + j * N) &&
          clearSight(w, p, p + i + j * N)
        )
          return true;
    return false;
  };
  function target(p: number, stage: number) {
    return route(w, p, false, (d) => {
      const c = w.land[d];
      return stage === 2
        ? d === gate
        : c.queue.length < (service(c.type)?.limit ?? 0) &&
            (stage === 0
              ? c.type === "觀景臺" && visible(d)
              : c.type === "茶屋" && c.stock > 0);
    });
  }
  if (w.open && w.time % 26 === 0 && w.guests.length < 200) {
    const path = target(gate, 0);
    if (path?.length) {
      w.guests.push({
        p: gate,
        id: w.next++,
        path,
        goal: path.at(-1)!,
        t: 0,
        phase: 0,
        budget: 45,
        wait: 0,
      });
      w.tickets += 25;
      w.cash += 25;
    }
  }
  for (const g of w.guests) {
    if (move(g, 0.065)) continue;
    if (g.p !== g.goal) {
      g.path = route(w, g.p, false, (d) => d === g.goal) ?? [];
      continue;
    }
    if (g.phase === 2) {
      g.phase = 3;
      continue;
    }
    const c = w.land[g.p];
    const rules = service(c.type);
    if (!rules) {
      g.phase = 2;
      g.goal = gate;
      continue;
    }
    if (!c.queue.includes(g.id) && c.queue.length < rules.limit)
      c.queue.push(g.id);
    if (c.queue.includes(g.id) && ++g.wait < 400) {
      if (c.queue[0] !== g.id || ++c.service < rules.ticks) continue;
      if (!g.phase && visible(g.p)) w.views++;
      if (
        g.phase === 1 &&
        rules.requiresStock &&
        c.stock &&
        g.budget >= rules.fee
      ) {
        g.budget -= rules.fee;
        c.stock--;
        w.cash += rules.fee;
        w.sales += rules.fee;
      }
    }
    if (c.queue[0] === g.id) c.service = 0;
    c.queue = c.queue.filter((i) => i !== g.id);
    g.wait = 0;
    g.phase++;
    let path = target(g.p, g.phase);
    if (!path) {
      g.phase = 2;
      path = target(g.p, 2);
    }
    g.goal = path?.at(-1) ?? gate;
    g.path = path ?? [];
  }
  w.guests = w.guests.filter((g) => g.phase < 3);
}
export function clearSight(w: World, p: number, d: number) {
  const dx = x(d) - x(p),
    dz = z(d) - z(p);
  const steps = Math.max(Math.abs(dx), Math.abs(dz));
  for (let k = 1; k < steps; k++) {
    const tile =
      w.land[
        p + Math.round((dx * k) / steps) + N * Math.round((dz * k) / steps)
      ];
    const eye =
      (w.land[p].h * 0.52 + 1.8) * (1 - k / steps) +
      ((w.land[d].h * 0.52 + 0.35) * k) / steps;
    if (tile.type === "林木" || tile.type === "茶屋" || tile.h * 0.52 > eye)
      return false;
  }
  return true;
}
export function demo(species: Species = "灣鱷") {
  const w = fresh();
  for (let i = 3; i <= 11; i++)
    for (let j = 4; j <= 11; j++)
      if (i === 3 || i === 11 || j === 4 || j === 11)
        edit(w, i + j * N, "圍欄");
  for (let j = 1; j <= 3; j++) edit(w, 7 + j * N, j === 3 ? "觀景臺" : "步道");
  for (let i = 4; i <= 10; i++)
    if (i !== 7) edit(w, i + 3 * N, i === 5 ? "茶屋" : "步道");
  if (species === "錦鯉") {
    for (let j = 5; j <= 7; j++)
      for (let i = 6; i <= 8; i++) edit(w, i + j * N, "池塘");
    edit(w, 5 + 5 * N, "食臺");
    edit(w, 9 + 7 * N, "食臺");
    for (const p of [7 + 5 * N, 6 + 7 * N, 8 + 6 * N]) edit(w, p, species);
    w.open = w.staff = true;
    return w;
  }
  for (let j = 6; j <= 9; j++)
    for (let i = 7; i <= 10; i++)
      if ((i - 8.7) ** 2 + (j - 7.2) ** 2 < 4.9) edit(w, i + j * N, "池塘");
  edit(w, 6 + 6 * N, "食臺");
  edit(w, 7 + 5 * N, species);
  edit(w, 5 + 7 * N, species);
  w.open = w.staff = true;
  return w;
}
