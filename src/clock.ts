// All simulation debt is measured in game milliseconds. A slow render never
// discards time. Backgrounding, unlike a render stall, intentionally suspends it.
export class ParkClock {
  private last: number;
  private pending = 0;
  constructor(now: number) {
    this.last = now;
  }
  reset(now: number, fraction = 0) {
    this.last = now;
    this.pending = fraction * 100;
  }
  advance(now: number, rate: number, step: () => void, paused?: () => boolean) {
    const elapsed = Math.max(0, now - this.last);
    this.last = now;
    if (rate > 0) {
      this.pending += elapsed * rate;
      // Bound a single callback during long stalls, retaining the balance.
      const n = Math.min(80, Math.floor(this.pending / 100));
      for (let i = 0; i < n; i++) {
        step();
        // An explicit pause takes effect at the event, including within a
        // long frame. Time after that instant belongs to the paused park.
        if (paused?.()) {
          this.pending = 0;
          return 0;
        }
      }
      this.pending -= 100 * n;
    }
    return Math.min(1, this.pending / 100);
  }
}
