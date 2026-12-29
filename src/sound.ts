import { acoustic, soundEvents, type Cue, type Ear } from "./soundscape.ts";
import type { World } from "./world.ts";
import { sample } from "./foley.ts";

export function nature() {
  let ctx: AudioContext | undefined, master: GainNode, rain: GainNode;
  let caption: ((cue: Cue, pan: number) => void) | undefined;
  let enabled = false,
    wet = false,
    level = 60,
    observe = soundEvents();
  const bank = new Map<string, AudioBuffer>();
  const voices = new Set<AudioBufferSourceNode>(),
    last = new Map<Cue, number>();
  function source(c: AudioContext, key: Parameters<typeof sample>[0]) {
    let buffer = bank.get(key);
    if (!buffer) {
      const pcm = sample(key, c.sampleRate);
      buffer = c.createBuffer(1, pcm.length, c.sampleRate);
      buffer.copyToChannel(pcm, 0);
      bank.set(key, buffer);
    }
    const player = c.createBufferSource();
    player.buffer = buffer;
    return player;
  }
  function weather(value: boolean) {
    wet = value;
    if (ctx) rain.gain.setTargetAtTime(wet ? 0.42 : 0, ctx.currentTime, 0.27);
  }
  function volume(value: number) {
    level = Math.max(0, Math.min(value, 100));
    if (ctx) master.gain.setTargetAtTime(level * 0.004, ctx.currentTime, 0.024);
  }
  function clear() {
    for (const v of voices) v.stop();
    voices.clear();
    last.clear();
    observe = soundEvents();
  }
  function visibility(hidden: boolean) {
    if (!ctx) return;
    if (hidden || !enabled) {
      clear();
      void ctx.suspend();
    } else void ctx.resume();
  }
  function toggle() {
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = level * 0.004;
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -5;
      limiter.knee.value = 4;
      limiter.ratio.value = 12;
      limiter.attack.value = 0.002;
      limiter.release.value = 0.1;
      master.connect(limiter).connect(ctx.destination);
      rain = ctx.createGain();
      rain.gain.value = wet ? 0.42 : 0;
      rain.connect(master);
      for (const key of ["wind", "rain"] as const) {
        const player = source(ctx, key);
        player.loop = true;
        player.connect(key === "wind" ? master : rain);
        player.start();
      }
    }
    enabled = !enabled;
    visibility(document.hidden);
    return enabled;
  }
  function play(key: Cue, gain: number, pan: number) {
    const c = ctx;
    if (gain < 0.048) return;
    caption?.(key, pan);
    if (!enabled || !c || !level || voices.size >= 6) return;
    const t = c.currentTime;
    if (t - (last.get(key) ?? -1) < 0.145) return;
    last.set(key, t);
    const player = source(c, key),
      amp = c.createGain(),
      stereo = c.createStereoPanner();
    amp.gain.value = gain;
    stereo.pan.value = pan * 0.86;
    player.playbackRate.value = 0.9 + Math.random() * 0.2;
    player.connect(amp).connect(stereo).connect(master);
    voices.add(player);
    player.onended = () => {
      voices.delete(player);
      player.disconnect();
      amp.disconnect();
      stereo.disconnect();
    };
    player.start();
  }
  function update(w: World, cam: Ear) {
    if (!enabled && !caption) return;
    observe(w, (key, p) => {
      const { gain, pan } = acoustic(w, p, cam);
      play(key, gain, pan);
    });
  }
  return {
    caption(listener: typeof caption) {
      caption = listener;
    },
    toggle,
    volume,
    weather,
    visibility,
    update,
    clear,
    build: () => play("build", 1, 0),
    get enabled() {
      return enabled;
    },
    get level() {
      return level;
    },
  };
}
