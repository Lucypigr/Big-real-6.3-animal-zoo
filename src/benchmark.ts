// Frame intervals are delimited by two consecutive foreground frame starts.
// CPU durations refer to the work submitted during the preceding interval.
const round = (n: number) => Math.round(n * 100) / 100;
type Sample = {
  sim: number;
  draw: number;
  triangles: number;
  animals: number;
  guests: number;
  tick: number;
  heapMB?: number;
  radius: number;
};
function summary(ms: number[], sum: number) {
  const times = ms.slice().sort((a, b) => a - b);
  const p = (q: number) => round(times[Math.ceil(times.length * q) - 1]);
  return {
    frames: ms.length,
    elapsedMs: round(sum),
    fps: round((1000 * ms.length) / sum),
    p50: p(0.5),
    p95: p(0.95),
    p99: p(0.99),
    max: p(1),
    over50: times.filter((x) => x > 50).length,
  };
}
export class Benchmark {
  duration: number;
  start: number;
  private origin?: number;
  private prev?: number;
  private pending?: Sample;
  private frames: number[] = [];
  private minute: number[] = [];
  private boundary = 0;
  private sim = 0;
  private draw = 0;
  private triangles = 0;
  private minutes: unknown[] = [];
  private initial?: Sample;
  constructor(now: number, seconds: 60 | 900) {
    this.duration = seconds * 1000;
    this.start = now + 5000;
  }
  status(now: number) {
    return now < this.start
      ? "暖機 " + Math.ceil((this.start - now) / 1000) + " 秒"
      : "量測 " +
          Math.max(
            0,
            Math.ceil((this.duration - (now - (this.origin ?? now))) / 1000),
          ) +
          " 秒";
  }
  frame(now: number, s: Sample) {
    if (now < this.start) return;
    if (this.origin === undefined) {
      this.origin = this.prev = this.boundary = now;
      this.pending = this.initial = s;
      return;
    }
    if (now <= this.prev!) return;
    const dt = now - this.prev!,
      prior = this.pending!;
    this.prev = now;
    this.pending = s;
    this.frames.push(dt);
    this.minute.push(dt);
    this.sim += prior.sim;
    this.draw += prior.draw;
    this.triangles += prior.triangles;
    const elapsed = now - this.origin;
    if (elapsed >= (this.minutes.length + 1) * 60000) {
      this.minutes.push({
        ...summary(this.minute, now - this.boundary),
        end: s,
      });
      this.minute = [];
      this.boundary = now;
    }
    if (elapsed < this.duration) return;
    return {
      ...summary(this.frames, elapsed),
      requestedSeconds: this.duration / 1000,
      initial: this.initial,
      end: s,
      meanSimulationMs: round(this.sim / this.frames.length),
      meanDrawSubmissionMs: round(this.draw / this.frames.length),
      meanActiveTriangles: Math.round(this.triangles / this.frames.length),
      minutes: this.minutes,
    };
  }
}
