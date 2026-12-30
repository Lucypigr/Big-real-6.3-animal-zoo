import { active } from "./expedition.ts";
import { allocate } from "./finance.ts";
import { invalidateGrid, supplied } from "./utilities.ts";
import { gate, type World } from "./world.ts";

export const disciplines = [
  "生態",
  "設施",
  "醫療",
  "安全",
  "環保",
  "遺傳",
] as const;
export type Discipline = (typeof disciplines)[number];
export const specialists = ["自然教育員", "技術研究員", "保育專員"] as const;
type Role = (typeof specialists)[number];
type Topic = {
  title: string;
  needs: Discipline[];
  role: Role;
  fund: number;
  ticks: number;
  points: number;
  impact: string;
};
export const researchTree: Record<Discipline, Topic> = {
  生態: {
    title: "棲域解說",
    needs: [],
    role: "自然教育員",
    fund: 85,
    ticks: 120,
    points: 0,
    impact: "觀景臺解說延伸至同一移動域的所有物種，依實際觀看分別累積保育點。",
  },
  設施: {
    title: "預防保養",
    needs: [],
    role: "技術研究員",
    fund: 100,
    ticks: 160,
    points: 0,
    impact:
      "每 10 秒按原有園地維護費節省 10%，節省金額向下取整，不減員工薪資。",
  },
  醫療: {
    title: "病歷協作",
    needs: ["生態"],
    role: "保育專員",
    fund: 125,
    ticks: 200,
    points: 0,
    impact: "新設休養區觀察、研究站新委託的檢疫與康復工時縮短 25%。仍需完成檢疫。",
  },
  安全: {
    title: "門閂預警",
    needs: ["設施"],
    role: "技術研究員",
    fund: 115,
    ticks: 180,
    points: 0,
    impact: "門閂每輪新增損耗降低 1，先於監測器生效。無法阻止演練。",
  },
  環保: {
    title: "循環水電",
    needs: ["設施"],
    role: "技術研究員",
    fund: 140,
    ticks: 200,
    points: 0,
    impact:
      "含分析室的研究站每刻用水 3 → 1，用電 5 → 3，釋出管網容量並降低費用。",
  },
  遺傳: {
    title: "族譜比對",
    needs: ["生態", "醫療"],
    role: "保育專員",
    fund: 175,
    ticks: 240,
    points: 1,
    impact:
      "利用保育交接紀錄建立園內族譜索引，虛構史前物種的新培育委託工時縮短 25%。",
  },
};
type RecordBase = {
  accelerated?: boolean;
  topic: Discipline;
  started: number;
  duration: number;
  sample: number;
  source?: number;
};
type Done = RecordBase & { at: number };
type Study = RecordBase & {
  progress: number;
  second: boolean;
  paused: boolean;
};
export type Research = {
  version: 1;
  roles: Role[];
  installed: number;
  completed: Done[];
  current?: Study;
  queue?: Discipline[];
  queueSources?: Partial<Record<Discipline, number>>;
  holdQueue?: true;
  cancelled: number;
  expenses: number;
};
export const equipment = 120,
  training = 65;
export const discovered = (w: World, topic: Discipline) =>
  !!w.research?.completed.some((r) => r.topic === topic);
export const applied = (w: World, topic: Discipline) =>
  active(w,"成果試用") || discovered(w,topic);
export function studyTime(w: World, topic: Discipline) {
  return researchTree[topic].ticks / (active(w, "快速研究") ? 2 : 1);
}
function spend(w: World, cost: number) {
  w.cash -= cost;
  w.spent += cost;
  if (w.research) w.research.expenses += cost;
  allocate(w, "research", cost);
}
export function install(w: World) {
  if (!w.institute) return "先在圖鑑設置研究站";
  if (w.research) return "已有分析室";
  if (w.cash < equipment) return "資金不足";
  if (!supplied(w, gate)) return "研究站水電中斷";
  w.research = {
    version: 1,
    installed: w.time,
    completed: [],
    roles: [],
    cancelled: 0,
    expenses: 0,
  };
  spend(w, equipment);
  invalidateGrid(w);
  return "";
}
export function train(w: World, role: Role) {
  const r = w.research;
  if (!r || !specialists.includes(role)) return "尚無分析室或專長不符";
  if (r.roles.includes(role)) return "已取得專長";
  if (w.cash < training) return "資金不足";
  spend(w, training);
  r.roles.push(role);
  return "";
}
export function evidence(w: World, topic: Discipline) {
  const s = w.institute;
  switch (topic) {
    case "生態":
      return {
        count: s?.cases.reduce((n, c) => n + c.lessons, 0) ?? 0,
        source: "在圖鑑開設解說，待遊客觀賞指定物種並完成一次解說",
      };
    case "設施":
      return {
        count: w.keeper?.delivered ?? 0,
        source: "請讓補給員送達一批補給，並保留人員與配送紀錄",
      };
    case "醫療":
      return {
        count: w.vet?.checks ?? 0,
        source: "到獸醫巡診預約健檢，完成一次現場診察",
      };
    case "安全":
      return {
        count: w.watch?.rounds ?? 0,
        source: "由保全沿步道完成一次工作門巡查",
      };
    case "環保":
      return {
        count: w.utilities?.billed ?? 0,
        source: "簽約供應水電，累計至少 $1 實際用量",
      };
    case "遺傳":
      return {
        count: s?.cases.reduce((n, c) => n + c.admitted + c.restored, 0) ?? 0,
        source: "完成一次研究站入園、放歸或保護區交接",
      };
  }
}
export function publication(w: World, topic: Discipline, id: number) {
  if (!w.district || id === w.district.id) return;
  return w.peers
    ?.find((p) => p.district?.id === id)
    ?.research?.completed.find(
      (r) => r.topic === topic && r.source === undefined,
    );
}
export function ready(w: World, topic: Discipline, source = w.research?.queueSources?.[topic]) {
  const s = w.institute,
    r = w.research,
    d = researchTree[topic];
  if (!s || !r) return "請先設置研究站及分析室";
  if (discovered(w, topic)) return "已應用於園區";
  if (r.current) return "分析室已有專案";
  if (r.queue?.includes(topic) && r.queueSources?.[topic] !== source)
    return "候補來源不同，請先取消原候補";
  const missing = d.needs.filter((n) => !discovered(w, n));
  if (missing.length) return "前置研究 · " + missing.join("、");
  if (!r.roles.includes(d.role)) return "缺少專長 · " + d.role;
  if (source !== undefined) {
    if (!publication(w, topic, source)) return "查無來源園的原始成果";
  } else {
    const proof = evidence(w, topic);
    if (!proof.count) return proof.source;
  }
  if (!supplied(w, gate)) return "研究站水電中斷";
  if (s.materials < 1) return "缺耗材，請補貨";
  if (s.points < d.points) return "保育點不足，請開設解說或完成放歸";
  if (w.cash < d.fund) return "資金不足";
  return "";
}
// A reservation spends nothing. Recheck evidence, staff and shared supplies
// at dispatch so a blocked high priority topic cannot stall independent work.
export function enqueueStudy(w: World, topic: Discipline, source?: number) {
  const r = w.research;
  if (!r || !disciplines.includes(topic)) return "請先設置分析室並選擇研究";
  if (discovered(w, topic) || r.current?.topic === topic || r.queue?.includes(topic))
    return "此項研究已受理";
  if (source !== undefined) {
    if (!publication(w, topic, source)) return "查無來源園的原始成果";
    (r.queueSources ??= {})[topic] = source;
  }
  (r.queue ??= []).push(topic);
  return "";
}
export function editStudyQueue(w: World, topic: Discipline, first = false) {
  const r = w.research, q = r?.queue;
  if (!r || !q || !q.includes(topic)) return "此項研究不在候補中";
  q.splice(q.indexOf(topic), 1);
  if (first) q.unshift(topic);
  else if (r.queueSources) {
    delete r.queueSources[topic];
    if (!Object.keys(r.queueSources).length) delete r.queueSources;
  }
  if (!q.length) {
    delete r.queue;
    delete r.holdQueue;
  }
  return "";
}
export function nextStudy(w: World) {
  const r = w.research;
  if (!r?.queue || r.current || r.holdQueue) return;
  return r.queue.find(topic => !ready(w, topic));
}
export function launch(w: World, topic: Discipline, source = w.research?.queueSources?.[topic]) {
  if (!disciplines.includes(topic)) return "找不到研究項目";
  const issue = ready(w, topic, source);
  if (issue) return issue;
  const r = w.research!,
    s = w.institute!,
    d = researchTree[topic];
  if (r.queue?.includes(topic)) editStudyQueue(w, topic);
  spend(w, d.fund);
  s.points -= d.points;
  s.materials--;
  r.current = {
    topic,
    sample:
      source === undefined
        ? evidence(w, topic).count
        : publication(w, topic, source)!.sample,
    ...(source === undefined ? {} : { source }),
    ...(w.expedition?.mode === "沙盒" ? { accelerated: active(w,"快速研究") } : {}),
    started: w.time,
    duration: studyTime(w, topic) / (source === undefined ? 1 : 2),
    progress: 0,
    second: false,
    paused: false,
  };
  return "";
}
export function cancelStudy(w: World) {
  const r = w.research;
  if (!r?.current) return "無進行中的專案";
  delete r.current;
  r.cancelled++;
  return "";
}
export function delay(w: World) {
  const c = w.research?.current;
  if (!c) return "";
  if (c.paused) return "已暫停";
  if (!supplied(w, gate)) return "停機 · 請至水電管網復供";
  if (!c.second && c.progress === c.duration / 2 && !w.institute!.materials)
    return "待補貨 · 複核需 1 份耗材";
  return "";
}
export function studyTick(w: World) {
  const r = w.research!,
    c = r.current;
  if (!c) {
    const topic = nextStudy(w);
    if (topic) launch(w, topic);
    return;
  }
  if (delay(w)) return;
  // The second half reserves a fresh pack only when review can actually start.
  if (!c.second && c.progress === c.duration / 2) {
    w.institute!.materials--;
    c.second = true;
  }
  if (++c.progress < c.duration) return;
  r.completed.push({
    topic: c.topic,
    sample: c.sample,
    ...(c.source === undefined ? {} : { source: c.source }),
    ...(c.accelerated === undefined ? {} : { accelerated: c.accelerated }),
    started: c.started,
    duration: c.duration,
    at: w.time,
  });
  delete r.current;
  if (c.topic === "環保") invalidateGrid(w);
}
export function validResearch(w: World) {
  const r = w.research;
  if (r === undefined) return true;
  const nat = (n: number) => Number.isSafeInteger(n) && n >= 0;
  if (
    !r ||
    !w.institute ||
    r.version !== 1 ||
    !nat(r.installed) ||
    r.installed > w.time ||
    !nat(r.cancelled) ||
    !nat(r.expenses) ||
    r.expenses > w.spent ||
    !Array.isArray(r.roles) ||
    new Set(r.roles).size !== r.roles.length ||
    !r.roles.every((n) => specialists.includes(n)) ||
    !Array.isArray(r.completed) ||
    r.completed.length > disciplines.length
  )
    return false;
  if (r.queue !== undefined && (
    !Array.isArray(r.queue) || !r.queue.length || r.queue.length > disciplines.length ||
    new Set(r.queue).size !== r.queue.length ||
    r.queue.some(t => !disciplines.includes(t) || t === r.current?.topic ||
      r.completed.some(d => d?.topic === t))
  )) return false;
  // Child parks do not carry peers. Check the original publication in validAlliance.
  if (r.queueSources !== undefined) {
    const sources = r.queueSources;
    if (!sources || typeof sources !== "object" || Array.isArray(sources) ||
        !r.queue || !w.district || !Object.keys(sources).length ||
        Object.entries(sources).some(([topic, id]) =>
          !r.queue!.includes(topic as Discipline) || !nat(id) || id === w.district!.id))
      return false;
  }
  if (r.holdQueue !== undefined && (r.holdQueue !== true || !r.queue)) return false;
  const seen = new Set<Discipline>();
  let last = r.installed,
    minimum = equipment + training * r.roles.length;
  const check = (d: RecordBase) => {
    if (
      !d ||
      !disciplines.includes(d.topic) ||
      seen.has(d.topic) ||
      !nat(d.started) ||
      !nat(d.sample) ||
      !d.sample ||
      d.started < last ||
      d.started > w.time ||
      (d.source !== undefined &&
        (!w.district || !nat(d.source) || d.source === w.district.id)) ||
      (d.accelerated !== undefined && (w.expedition?.mode !== "沙盒" || typeof d.accelerated !== "boolean")) ||
      d.duration !== (d.accelerated === undefined ? studyTime(w,d.topic) :
        researchTree[d.topic].ticks / (d.accelerated ? 2 : 1)) / (d.source === undefined ? 1 : 2)
    )
      return false;
    // A retired keeper takes their delivery count with them. Other
    // evidence totals are cumulative and cannot fall below the receipt.
    if (
      d.source === undefined &&
      d.topic !== "設施" &&
      d.sample > evidence(w, d.topic).count
    )
      return false;
    const spec = researchTree[d.topic];
    if (!spec.needs.every((n) => seen.has(n)) || !r.roles.includes(spec.role))
      return false;
    minimum += spec.fund;
    return true;
  };
  for (const d of r.completed) {
    if (
      !check(d) ||
      !nat(d.at) ||
      d.at > w.time ||
      d.at - d.started < d.duration
    )
      return false;
    seen.add(d.topic);
    last = d.at;
  }
  const c = r.current;
  if (
    c !== undefined &&
    (!check(c) ||
      typeof c.paused !== "boolean" ||
      !nat(c.progress) ||
      c.progress >= c.duration ||
      c.progress > w.time - c.started ||
      c.second !== Boolean(c.progress > c.duration / 2))
  )
    return false;
  return (
    r.expenses >= minimum + 85 * r.cancelled &&
    r.expenses <= minimum + 175 * r.cancelled
  );
}
