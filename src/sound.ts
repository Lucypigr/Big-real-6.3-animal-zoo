// Wind filtered through the canopy, plus a short wooden knock for construction.
export function nature() {
  let audio: AudioContext | undefined;
  let master: GainNode;
  let enabled = false;
  function toggle() {
    if (!audio) {
      audio = new AudioContext();
      master = audio.createGain();
      master.connect(audio.destination);
      const buf = audio.createBuffer(1, audio.sampleRate * 7, audio.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const wind = audio.createBufferSource();
      wind.buffer = buf;
      wind.loop = true;
      const filter = audio.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 480;
      const lfo = audio.createOscillator();
      lfo.frequency.value = 0.128;
      const depth = audio.createGain();
      depth.gain.value = 260;
      lfo.connect(depth).connect(filter.frequency);
      lfo.start();
      wind.connect(filter).connect(master);
      wind.start();
    }
    enabled = !enabled;
    if (enabled) void audio.resume();
    else void audio.suspend();
    master.gain.value = 0.17;
    return enabled;
  }
  function build() {
    if (!audio || !enabled) return;
    const t = audio.currentTime,
      osc = audio.createOscillator(),
      env = audio.createGain();
    osc.frequency.value = 388;
    osc.frequency.exponentialRampToValueAtTime(104, t + 0.08);
    env.gain.value = 0.52;
    env.gain.exponentialRampToValueAtTime(0.001, t + 0.096);
    osc.connect(env).connect(master);
    osc.start();
    osc.stop(t + 0.1);
  }
  return { toggle, build };
}
