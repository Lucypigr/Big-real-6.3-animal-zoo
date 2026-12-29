import { extinct, type Institute } from "./institute.ts";
import type { World } from "./world.ts";

// Counters use settled visits and completed placements. A loaded save never
// replays a reward, even if the player opens the letter after its deadline.
export const paths = [
  {
    name: "河谷小學",
    ask: "林老師：「孩子們從溪邊撿到一枚蛋殼。能帶他們看看，活著的動物在哪裡喝水、躲雨嗎？」",
    goal: "現代物種解說",
    need: 4,
    seconds: 120,
    points: 2,
    end: "孩子們把觀察畫成溪岸地圖，空白處寫著「下回再來看」。",
  },
  {
    name: "岩層工作室",
    ask: "許館員：「展櫃只放得下一塊骨頭。我想讓大家看看，骨頭之外還有多少是推測。」",
    goal: "史前物種解說",
    need: 3,
    seconds: 150,
    points: 2,
    end: "館員給展櫃加了一層描圖紙。掀起復原圖，就能看見化石留下的輪廓。",
  },
  {
    name: "溪口守望隊",
    ask: "阿潤：「雨停了，溪水也退了。這趟車留給能回家的動物，好嗎？」",
    goal: "現代野生動物放歸",
    need: 1,
    seconds: 180,
    points: 3,
    end: "阿潤寄來一張空籠子的照片。車轍旁多了一串小小的足跡。",
  },
  {
    name: "山麓庇護所",
    ask: "伍主任：「復育個體在今天找不到原來的家。我們願意把最後一塊地留給牠。」",
    goal: "史前個體轉往保護區",
    need: 1,
    seconds: 240,
    points: 4,
    end: "山麓的圍欄後多了一條獸徑。主任把第一次巡查的筆記寄來了。",
  },
] as const;
type Letter = {
  choice: number;
  start: number;
  baseline: number;
  closed?: number;
};
export type Letters = { history: Letter[]; active?: Letter };
function tally(s: Institute, i: number) {
  return s.cases.reduce(
    (sum, n) =>
      sum +
      (Number(extinct(n.species)) !== i % 2
        ? 0
        : i < 2
          ? n.lessons
          : n.species === "錦鯉"
            ? 0
            : n.restored),
    0,
  );
}
export function acceptLetter(w: World, i: number) {
  const s = w.institute;
  if (!s || !Number.isInteger(i) || !paths[i])
    return "請先設置研究站並選擇來信";
  const box: Letters = s.letters ?? { history: [] };
  if (box.active) return "請先處理已回信的邀請";
  if (Math.floor(i / 2) !== box.history.length)
    return "這期邀請已結束或尚未開放";
  if (!box.history.length && !s.cases.some((c) => c.lessons))
    return "先讓遊客完成一次解說";
  s.letters = box;
  box.active = { choice: i, start: w.time, baseline: tally(s, i) };
  return "";
}
export function progress(w: World) {
  const s = w.institute,
    l = s?.letters?.active;
  if (!l || !s) return;
  const path = paths[l.choice];
  return {
    path,
    done: tally(s, l.choice) - l.baseline,
    left: l.start + path.seconds * 10 - w.time,
  };
}
export function reply(w: World) {
  const s = w.institute,
    b = s?.letters,
    l = b?.active,
    p = progress(w);
  if (!p || !l || !b || !s) return "沒有處理中的邀請";
  if (p.left >= 0 && p.done < p.path.need) return "尚未達標";
  delete b.active;
  if (p.left < 0) return "錯過交件，請重新選擇來信";
  s.points += p.path.points;
  b.history.push({ ...l, closed: w.time });
  return "";
}
export function validLetters(s: Institute, time: number) {
  const b = s.letters;
  if (b === undefined) return true;
  if (
    !b ||
    !Array.isArray(b.history) ||
    b.history.length > 2 ||
    !s.cases.some((c) => c.lessons)
  )
    return false;
  let last = 0;
  const valid = (l: Letter, index: number, closed: boolean) => {
    if (
      !l ||
      !Number.isInteger(l.choice) ||
      !paths[l.choice] ||
      Math.floor(l.choice / 2) !== index ||
      !Number.isSafeInteger(l.start) ||
      l.start < last ||
      l.start > time ||
      !Number.isSafeInteger(l.baseline) ||
      l.baseline < 0
    )
      return false;
    const p = paths[l.choice];
    if (tally(s, l.choice) < l.baseline + (closed ? p.need : 0)) return false;
    if (!closed) return l.closed === undefined;
    if (
      l.closed === undefined ||
      !Number.isSafeInteger(l.closed) ||
      l.closed < l.start ||
      l.closed > time ||
      l.closed > l.start + p.seconds * 10
    )
      return false;
    last = l.closed;
    return true;
  };
  return (
    b.history.every((l, i) => valid(l, i, true)) &&
    (b.active === undefined || valid(b.active, b.history.length, false))
  );
}
