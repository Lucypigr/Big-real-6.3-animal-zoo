// The scene owns actors. Release a template only after its last actor is gone.
// A late result belongs to the current park only if it still needs that asset.
export class RigPool<T extends { dispose(): void }> {
  readonly ready = new Map<string, T>();
  private readonly active = new Set<string>();
  private readonly retryAt = new Map<string, number>();
  private readonly pending = new Set<string>();
  private readonly waiting = new Set<string>();
  // Map insertion order is the time an unused template became idle.
  private readonly idle = new Map<string, boolean>();
  private running = 0;
  private readonly load: (file: string) => Promise<T>;
  private readonly now: () => number;
  constructor(
    load: (file: string) => Promise<T>,
    now = () => performance.now(),
  ) {
    this.load = load;
    this.now = now;
  }
  matches(assets: ReadonlySet<string>) {
    if (assets.size !== this.active.size) return false;
    for (const key of assets) if (!this.active.has(key)) return false;
    return true;
  }
  private needed(file: string) {
    return this.active.has(file.replace(/-(far|mid)$/, ""));
  }
  retain(assets: ReadonlySet<string>) {
    for (const asset of this.active)
      if (!assets.has(asset)) this.active.delete(asset);
    for (const asset of assets) this.active.add(asset);
    for (const [key, rig] of this.ready)
      if (!this.needed(key)) {
        this.idle.delete(key);
        this.ready.delete(key);
        rig.dispose();
      }
    for (const key of this.retryAt.keys())
      if (!this.needed(key)) this.retryAt.delete(key);
    for (const key of this.waiting)
      if (!this.needed(key)) this.waiting.delete(key);
  }
  // Called after retiring actors. Never evict a live instance's shared
  // buffers or a requested fallback. Keep two spare templates per detail tier
  // for returning to a recent pair without fetching their skins again.
  sweep(pinned: ReadonlySet<string>) {
    for (const key of this.ready.keys()) {
      if (key.endsWith("-far")) continue;
      if (pinned.has(key)) this.idle.delete(key);
      else if (!this.idle.has(key)) this.idle.set(key, key.endsWith("-mid"));
    }
    if (this.idle.size <= 2) return;
    let mid = 0;
    for (const isMid of this.idle.values()) if (isMid) mid++;
    let near = this.idle.size - mid;
    for (const [key, isMid] of this.idle) {
      if ((isMid ? mid : near) <= 2) continue;
      if (isMid) mid--;
      else near--;
      const rig = this.ready.get(key)!;
      this.ready.delete(key);
      this.idle.delete(key);
      rig.dispose();
    }
  }
  failed(key: string) {
    return this.retryAt.has(key);
  }
  retry() {
    this.retryAt.clear();
  }
  request(key: string) {
    if (
      this.ready.has(key) ||
      this.pending.has(key) ||
      this.waiting.has(key) ||
      !this.needed(key) ||
      (this.retryAt.get(key) ?? 0) > this.now()
    )
      return;
    this.waiting.add(key);
    this.pump();
  }
  private pump() {
    while (this.running < 4 && this.waiting.size) {
      const key = this.waiting.values().next().value!;
      this.waiting.delete(key);
      this.pending.add(key);
      this.running++;
      void this.fetch(key);
    }
  }
  private async fetch(key: string) {
    try {
      const rig = await this.load(key);
      if (!this.needed(key)) {
        rig.dispose();
        return;
      }
      this.retryAt.delete(key);
      this.ready.set(key, rig);
    } catch (error) {
      if (this.needed(key)) {
        this.retryAt.set(key, this.now() + 15000);
        console.warn("模型載入失敗，15 秒後重試", key, error);
      }
    } finally {
      this.pending.delete(key);
      this.running--;
      this.pump();
    }
  }
  async prime(assets: ReadonlySet<string>, progress: (done: number) => void) {
    this.retain(assets);
    let done = 0;
    const queue = [...assets];
    const worker = async () => {
      while (queue.length) {
        const key = queue.shift()! + "-far";
        this.ready.set(key, await this.load(key));
        progress(++done);
      }
    };
    await Promise.all(
      Array.from({ length: Math.min(4, queue.length) }, worker),
    );
  }
}
