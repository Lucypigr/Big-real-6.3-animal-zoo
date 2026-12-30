import {canopy} from "./phenology.ts";
import type { World } from "./world.ts";
export type Climate = { version: 1; seed: number; region: number; shade?: true; snow?: number };
const seasons = ["春", "夏", "秋", "冬"];
const normal = [20, 16, 28, 22, 31, -4, 24, 10];
const amplitude = [10, 11, 3, 8, 10, 14, 5, 12];
const humidity = [52, 69, 88, 85, 19, 62, 79, 65];
export function enableClimate(w: World) {
  if (w.climate) {
    delete w.climate;
    if(w.hazards) w.hazards.enabled=false;
    return;
  }
  const region = w.expedition?.region ?? w.district?.region ?? 1;
  w.climate = {
    version: 1,
    region: region < 0 ? 1 : region,
    seed: w.expedition?.seed ?? w.district?.seed ?? w.seed >>> 0,
  };
}
export function validClimate(w: World) {
  const c = w.climate;
  return (
    c === undefined ||
    (!!c &&
      c.version === 1 &&
      (c.shade === undefined || c.shade === true) &&
      Number.isInteger(c.region) &&
      c.region >= 0 &&
      c.region < 8 &&
      Number.isInteger(c.seed) &&
      c.seed >= 0 &&
      c.seed <= 0xffffffff &&
      (c.snow === undefined || (Number.isInteger(c.snow) && c.snow >= 0 && c.snow <= 600)))
  );
}
// Deterministic daily weather independent of visits, view position and rendering.
export function skyAt(c: Climate, time: number) {
  const day = Math.floor(time / 600),
    phase = time % 600,
    r = c.region;
  let x = Math.imul(c.seed ^ (day + 1), 0x45d9f3b);
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b) >>> 0;
  const quarter = Math.floor(day / 3) % 4;
  const temp = normal[r] + amplitude[r] * [0, 1, 0, -1][quarter] + (x % 7) - 3;
  const rh = Math.min(100, humidity[r] + ((x >>> 8) % 17) - 8);
  const wind = 2 + ((x >>> 16) % 13);
  const wet = (x >>> 20) % 100 < rh * 0.67;
  const light =
    phase < 300 ? "白晝" : phase < 370 ? "夕照" : phase < 540 ? "夜間" : "晨曦";
  const forecast = wet
    ? temp <= 0
      ? "降雪"
      : wind >= 10
        ? "暴雨"
        : "陣雨"
    : rh >= 68
      ? "晨霧"
      : "晴朗";
  const weather = wet
    ? phase >= 100 && phase < 300
      ? forecast
      : "晴朗"
    : phase < 100
      ? forecast
      : "晴朗";
  return {
    day: day + 1,
    light,
    season: seasons[quarter],
    temp,
    rh,
    wind,
    weather,
    forecast,
  };
}
export function slowTransit(w: World, time = w.time) {
  return time % 4 === 0 && adverseWeather(w,time);
}
export function adverseWeather(w: World, time = w.time) {
  if (!w.climate) return false;
  const { weather } = skyAt(w.climate, time);
  return (
    (weather === "暴雨" && !!w.rainUntil) ||
    weather === "降雪" ||
    weather === "晨霧"
  );
}
export function climateTick(w: World) {
  const c = w.climate;
  if (!c) return;
  const sky = skyAt(c, w.time);
  if (
    w.time % 600 === 100 &&
    !w.rainUntil &&
    (sky.weather === "暴雨" || sky.weather === "陣雨")
  )
    w.rainUntil = w.time + 200;
  // One snow event deposits two thirds of a full layer. Track elapsed
  // simulation steps only, including when a park is off camera.
  const change = w.rainUntil ? -4 : sky.weather === "降雪" ? 2
    : sky.temp > 0 ? -Math.min(4, Math.ceil(sky.temp / 4)) : w.time % 10 === 0 ? -1 : 0;
  const pack = Math.min(600, (c.snow ?? 0) + change);
  if (pack > 0) c.snow = pack;
  else if (c.snow !== undefined) delete c.snow;
  return sky;
}
export function bulletin(w: World) {
  if (!w.climate) return "固定日照 · 可手動降雨";
  const now = skyAt(w.climate, w.time),
    next = skyAt(w.climate, w.time + 600);
  return (
    now.season +
    "季 第 " +
    now.day +
    " 日 · " +
    now.light +
    " · " +
    (w.rainUntil
      ? now.weather === "暴雨"
        ? "暴雨"
        : "陣雨"
      : now.weather.endsWith("雨")
        ? "放晴"
        : now.weather) +
    "\n" +
    now.temp +
    "°C · 濕度 " +
    now.rh +
    "% · 風速 " +
    now.wind +
    " m/s\n林相 · "+canopy(w.climate.region,w.time).label+" · 明日 " +
    next.forecast +
    " · " +
    next.temp +
    "°C" +
    (w.climate.snow ? "\n草地積雪 · " + (w.climate.snow < 150 ? "薄雪" : w.climate.snow < 400 ? "覆雪" : "厚雪") +
      (w.rainUntil || now.temp > 0 ? " · 消融中" : now.weather === "降雪" ? " · 堆積中" : " · 緩慢消退") : "")
  );
}
