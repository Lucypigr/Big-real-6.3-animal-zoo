// Tint the existing olive leaf texture, interpolating between mid-season anchors.
const broad = [
  [0.93, 0.93, 0.58],
  [0.58, 0.74, 0.45],
  [1.52, 0.55, 0.19],
  [0.91, 0.73, 0.66],
];
const pine = [
  [0.72, 0.84, 0.68],
  [0.62, 0.74, 0.62],
  [0.7, 0.75, 0.58],
  [0.68, 0.76, 0.78],
];
const states = ["展葉", "盛綠", "轉金", "休眠"];
export function canopy(region: number, time: number) {
  const phase = (time % 7200) / 1800;
  const a = Math.floor(phase + 0.5),
    t = phase + 0.5 - a;
  const blend = t * t * (3 - 2 * t);
  const tropical = [2, 6].includes(region);
  const strength = tropical ? 0.13 : region === 4 ? 0.47 : 1;
  function tint(base: number[], palette: number[][]) {
    return base.map((v, i) => {
      const from = palette[(a + 3) % 4][i],
        to = palette[a % 4][i];
      return v + strength * (from + blend * (to - from) - v);
    });
  }
  return {
    oak: tint([160 / 255, 174 / 255, 132 / 255], broad),
    fir: tint([171 / 255, 196 / 255, 171 / 255], pine),
    label: tropical ? "常綠" : states[Math.floor(phase)],
  };
}
// Coherent gusts pass through neighbouring crowns with a small phase offset.
export function sway(time: number, site: number, wind: number) {
  return (
    wind *
    (0.0009 +
      0.00054 * Math.sin(time * 0.17 - (site % 15) * 0.32) +
      0.00036 * Math.sin(time * 0.43 + site * 3.11))
  );
}
