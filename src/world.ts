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
export const catalog = {
  灣鱷: { asset: "river", cost: 500, domain: "兩棲", length: 4, speed: 0.28 },
};
type Mobile = { id: number; p: number; path: number[]; t: number };
type Animal = Mobile & {
  species: keyof typeof catalog;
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
export function route(
  w: World,
  p: number,
  animal: boolean,
  match: (d: number) => boolean,
) {
  const q = [p],
    prev = new Map([[p, -1]]);
  for (const d of q) {
    if (match(d)) {
      const path = [];
      for (let i = d; i !== p; i = prev.get(i)!) path.push(i);
      return path.reverse();
    }
    for (const n of near(d))
      if (
        !prev.has(n) &&
        (animal ? habitat : publicWay)(w.land[n].type) &&
        Math.abs(w.land[n].h - w.land[d].h) <= 1
      ) {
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
export type Tool = Tile | "升高" | "降低" | "補料" | "灣鱷" | "拆除" | "治療";
export function edit(w: World, p: number, tool: Tool) {
  const c = w.land[p];
  if (!c || p === gate) return "請選入口以外的園地";
  const cost =
    tool === "灣鱷"
      ? catalog[tool].cost
      : tool === "補料"
        ? 35
        : tool === "治療"
          ? 75
          : tool in price
            ? price[tool as Tile]
            : 10;
  if (w.cash < cost) return "資金不足";
  if (tool === "灣鱷") {
    if (!habitat(c.type) || w.animals.some((a) => a.p === p))
      return "請選空曠棲地";
    w.animals.push({
      id: w.next++,
      species: tool,
      p,
      path: [],
      t: 0,
      hunger: 64,
      thirst: 55,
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
      w.animals.some((a) => a.p === p || a.path[0] === p) ||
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
    if (
      w.guests.some(
        (g) => g.path.includes(p) && !route(w, g.p, false, (d) => d === g.goal),
      )
    ) {
      Object.assign(c, old);
      return "請保留遊客通道";
    }
    if (
      publicWay(old.type) &&
      w.land.some(
        (l, i) => publicWay(l.type) && !route(w, i, false, (d) => d === gate),
      )
    ) {
      Object.assign(c, old);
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
  for (const a of w.animals) {
    a.hunger = Math.min(100, a.hunger + 0.09);
    a.thirst = Math.min(100, a.thirst + 0.12);
    if (Math.max(a.hunger, a.thirst) > 90)
      a.health = Math.max(0, a.health - 0.1);
    if (a.timer > 0) {
      a.timer--;
      continue;
    }
    if (a.path.length && a.t === 0) {
      const dest = a.path[0];
      if (occupied.has(dest)) {
        const spare = near(a.p).find(
          (d) =>
            habitat(w.land[d].type) &&
            !occupied.has(d) &&
            Math.abs(w.land[d].h - w.land[a.p].h) <= 1,
        );
        a.path = spare === undefined ? [] : [spare];
        a.action = "避讓";
        continue;
      }
      occupied.set(dest, a.id);
    }
    if (move(a, catalog[a.species].speed / 10)) {
      a.energy -= 0.12;
      continue;
    }
    const c = w.land[a.p];
    if (a.hunger >= 45 && c.type === "食臺" && c.stock) {
      c.stock--;
      a.hunger = 0;
      a.action = "進食";
      a.timer = 35;
      continue;
    }
    if (a.thirst >= 40 && c.type === "池塘") {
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
      [
        a.hunger - 45,
        "覓食",
        (p) => w.land[p].type === "食臺" && w.land[p].stock > 0,
      ],
      [a.thirst - 40, "找水", (p) => w.land[p].type === "池塘"],
      [
        random(w) < 0.3 ? 0 : -1,
        "社交",
        (p) => near(p).some((n) => occupied.has(n) && occupied.get(n) !== a.id),
      ],
    ];
    a.action = "巡遊";
    for (const [value, label, match] of choices.sort((a, b) => b[0] - a[0])) {
      if (value < 0) continue;
      const path = route(w, a.p, true, match);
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
          habitat(w.land[d].type) &&
          Math.abs(w.land[d].h - c.h) <= 1 &&
          !occupied.has(d),
      );
      if (options.length)
        a.path = [options[Math.floor(random(w) * options.length)]];
      else a.action = "受困";
    }
  }
  const visible = (p: number) => {
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++)
        if (
          i * i + j * j <= 10 &&
          x(p) + i >= 0 &&
          x(p) + i < N &&
          occupied.has(p + i + j * N)
        )
          return true;
    return false;
  };
  function target(p: number, stage: number) {
    return route(w, p, false, (d) => {
      const c = w.land[d];
      return stage === 2
        ? d === gate
        : c.queue.length < 6 &&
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
    if (!c.queue.includes(g.id) && c.queue.length < 6) c.queue.push(g.id);
    if (c.queue.includes(g.id) && ++g.wait < 400) {
      if (c.queue[0] !== g.id || ++c.service < 36) continue;
      if (!g.phase && visible(g.p)) w.views++;
      if (g.phase === 1 && c.stock && g.budget >= 12) {
        g.budget -= 12;
        c.stock--;
        w.cash += 12;
        w.sales += 12;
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
export function demo() {
  const w = fresh();
  for (let i = 3; i <= 11; i++)
    for (let j = 4; j <= 11; j++)
      if (i === 3 || i === 11 || j === 4 || j === 11)
        edit(w, i + j * N, "圍欄");
  for (let j = 1; j <= 3; j++) edit(w, 7 + j * N, j === 3 ? "觀景臺" : "步道");
  for (let i = 4; i <= 10; i++)
    if (i !== 7) edit(w, i + 3 * N, i === 5 ? "茶屋" : "步道");
  for (let j = 6; j <= 9; j++)
    for (let i = 7; i <= 10; i++)
      if ((i - 8.7) ** 2 + (j - 7.2) ** 2 < 4.9) edit(w, i + j * N, "池塘");
  edit(w, 6 + 6 * N, "食臺");
  edit(w, 7 + 5 * N, "灣鱷");
  edit(w, 5 + 7 * N, "灣鱷");
  w.open = w.staff = true;
  return w;
}
