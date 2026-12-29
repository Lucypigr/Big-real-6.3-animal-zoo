import type { Cue } from "./soundscape.ts";
// Original non-musical PCM. Band-limited impacts, feather sweeps and
// damped air bubbles share a small cache across species and playback rates.
export function sample(kind: Cue | "wind" | "rain", rate: number) {
  const data = new Float32Array(
    Math.ceil(rate * (kind === "wind" || kind === "rain" ? 5 : 0.58)),
  );
  let seed = kind === "rain" ? 5813 : 3187;
  const random = () => (seed = Math.imul(16807, seed) >>> 0) / 4294967296;
  function burst(
    start: number,
    length: number,
    cut: number,
    amp: number,
    attack = 0.03,
  ) {
    let lo = 0,
      base = 0;
    const k = 1 - Math.exp((-2 * Math.PI * cut) / rate);
    const offset = Math.floor(start * rate);
    for (let i = 0; i < rate * length && i + offset < data.length; i++) {
      const t = i / (rate * length);
      lo += (random() * 2 - 1 - lo) * k;
      base += (lo - base) * k * 0.22;
      data[i + offset] +=
        (lo - base) * amp * Math.min(t / attack, 1) * (1 - t) ** 2;
    }
  }
  function ring(
    start: number,
    hz: number,
    end: number,
    decay: number,
    amp: number,
  ) {
    let phase = 0;
    const offset = Math.floor(start * rate);
    for (let i = 0; i < rate * decay * 8 && i + offset < data.length; i++) {
      const t = i / rate,
        e = Math.exp(-t / decay);
      phase += (2 * Math.PI * (end + (hz - end) * e)) / rate;
      data[i + offset] += amp * Math.sin(phase) * e * Math.min(1, 900 * t);
    }
  }
  switch (kind) {
    case "wing":
      for (const at of [0, 0.215]) {
        burst(at, 0.33, 575, 2.3, 0.31);
        burst(at + 0.042, 0.24, 2400, 0.32, 0.3);
      }
      break;
    case "step":
      burst(0, 0.19, 430, 1.95);
      burst(0.028, 0.13, 2200, 0.4);
      ring(0, 143, 56, 0.039, 0.33);
      break;
    case "bite":
      for (const at of [0, 0.13, 0.29]) {
        burst(at, 0.12, 1650, 0.85);
        burst(at + 0.032, 0.064, 5100, 0.28);
      }
      break;
    case "splash":
      burst(0, 0.48, 1300, 1.2, 0.09);
      burst(0.05, 0.39, 4900, 0.48, 0.1);
    case "sip": {
      const splash = kind === "splash";
      for (let i = 0; i < (splash ? 34 : 13); i++) {
        const at = random() * 0.38,
          f = 260 + random() ** 2 * 1450;
        ring(
          at,
          f,
          f * 1.85,
          0.009 + random() * 0.014,
          0.055 + random() * 0.074,
        );
        burst(at, 0.065, 3200, 0.12);
      }
      if (!splash) burst(0, 0.46, 740, 0.8, 0.35);
      break;
    }
    case "cup":
      ring(0, 1210, 1200, 0.065, 0.21);
      ring(0, 3104, 3100, 0.041, 0.11);
      burst(0.002, 0.075, 3600, 0.32);
      burst(0.108, 0.13, 870, 0.48);
      break;
    case "build":
      ring(0, 388, 104, 0.032, 0.6);
      burst(0.004, 0.085, 1800, 0.51);
      break;
    case "wind":
    case "rain": {
      let low = 0,
        slow = 0;
      for (let i = 0; i < data.length; i++) {
        const t = i / rate;
        const k =
          kind === "rain"
            ? 0.46
            : 0.047 + 0.022 * Math.sin((t * 2 * Math.PI) / 5);
        low += k * (random() * 2 - 1 - low);
        slow += k * 0.13 * (low - slow);
        data[i] = (low - slow) * (kind === "rain" ? 0.3 : 0.57);
      }
      if (kind === "rain")
        for (let i = 0; i < 380; i++)
          burst(random() * 4.95, 0.04, 1500 + random() * 3900, 0.2);
      break;
    }
  }
  const fade = Math.ceil(rate * 0.003);
  for (let i = 0; i < fade; i++) {
    if (kind === "rain" || kind === "wind") data[i] *= i / fade;
    data[data.length - i - 1] *= i / fade;
  }
  return data;
}
