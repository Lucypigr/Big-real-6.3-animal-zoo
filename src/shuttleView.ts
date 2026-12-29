import { stopName, stopsOf } from "./multistop.ts";
import { transitMesh } from "./transitMesh.ts";
import { type Mesh, Vector3 as V, type Scene } from "@babylonjs/core";
import { travelTicks, type RideLine } from "./transport.ts";
import { pitch } from "./terrain.ts";

const jade = "176055",
  dark = "123a39",
  cream = "fff0c6",
  brass = "deaa58",
  tyre = "292a29",
  wood = "aa6435";
export function shuttleView(
  scene: Scene,
  dynamic: boolean,
  position: (p: number) => V,
) {
  let car: Mesh | undefined,
    stops: Mesh[] = [],
    axles: Mesh[] = [],
    key = "",
    yaw = 0;
  let angles: number[] = [];
  let centres: V[] = [];
  const { box, round, batch } = transitMesh(scene, dynamic);
  function build() {
    box(dark, 0, 0.33, 0, 1.13, 0.22, 2.67);
    box(brass, 0, 0.45, 0, 1.19, 0.046, 2.72);
    box(jade, 0, 0.51, 0, 1.17, 0.08, 2.68);
    box(jade, -0.19, 0.65, 0, 0.72, 0.27, 2.49);
    box(dark, -0.43, 0.99, 0, 0.12, 0.56, 2.54).rotation.z = 0.09;
    for (let j = 0; j < 5; j++) {
      box(wood, -0.37 + j * 0.117, 0.805, 0, 0.108, 0.056, 2.46);
      box(wood, -0.34 - j * 0.01, 0.86 + j * 0.1, 0, 0.065, 0.081, 2.46);
    }
    for (const sign of [-1, 1]) {
      const end = 1.29 * sign;
      box(cream, 0, 0.7, end, 1.19, 0.36, 0.1);
      box(dark, 0, 0.9, end, 1.2, 0.052, 0.12);
      for (const side of [-1, 1]) {
        const x = 0.55 * side;
        round(brass, x, 1.45, end, 0.056, 1.11);
        round(cream, x, 1.81, end, 0.074, 0.27);
        round(dark, x, 1.12, end, 0.067, 0.35);
        round(dark, 0.39 * side, 0.704, 1.346 * sign, 0.175, 0.04).rotation.x =
          Math.PI / 2;
        round(
          "ffda82",
          0.39 * side,
          0.704,
          1.37 * sign,
          0.128,
          0.015,
        ).rotation.x = Math.PI / 2;
      }
      for (let j = -2; j <= 2; j++)
        box(jade, 0.072 * j, 0.68, 1.346 * sign, 0.043, 0.14, 0.027);
      box(dark, 0, 0.354, 1.357 * sign, 1.21, 0.113, 0.082);
      box(jade, 0, 1.965, end, 1.19, 0.11, 0.12);
      box(cream, sign * 0.64, 1.978, 0, 0.067, 0.1, 2.86);
      box(brass, sign * 0.644, 2.044, 0, 0.073, 0.031, 2.86);
    }
    // Crown the canopy with a gently cambered series of enamel panels.
    for (let j = -5; j <= 5; j++)
      box(
        jade,
        0.116 * j,
        2.114 - 0.003 * j * j,
        0,
        0.12,
        0.071,
        2.86,
      ).rotation.z = -j * 0.052;
    box(cream, 0, 2.16, 0, 0.088, 0.034, 2.86);
    car = batch("shuttle-car");
    for (const s of [-1, 1]) {
      round(dark, 0, 0, 0, 0.1, 1.08, true);
      for (const side of [-1, 1]) {
        round(tyre, side * 0.55, 0, 0, 0.505, 0.175, true);
        round(cream, side * 0.64, 0, 0, 0.32, 0.02, true);
        round(dark, side * 0.654, 0, 0, 0.255, 0.02, true);
        for (let i = 0; i < 3; i++)
          box(brass, side * 0.668, 0, 0, 0.018, 0.239, 0.022).rotation.x =
            (i * Math.PI) / 3;
        round(brass, side * 0.68, 0, 0, 0.085, 0.026, true);
      }
      const axle = batch("shuttle-axle");
      axle.parent = car;
      axle.position.set(0, 0.297, s * 0.932);
      axles.push(axle);
    }
  }
  function station(id: string) {
    box("927450", 1.12, 0.055, 0, 0.69, 0.072, 2.95);
    box(brass, 0.82, 0.1, 0, 0.08, 0.017, 2.94);
    for (let j = -4; j <= 4; j++)
      box("e8c584", 1.18, 0.095, j * 0.33, 0.49, 0.016, 0.024);
    round(dark, 1.34, 1.11, -1.23, 0.082, 2.16);
    round(brass, 1.34, 0.226, -1.23, 0.153, 0.28);
    round(brass, 1.34, 2.04, -1.23, 0.68, 0.094, true);
    round(jade, 1.34, 2.04, -1.23, 0.6, 0.101, true);
    for (const sign of [-1, 1]) {
      const x = 1.34 + 0.053 * sign;
      if (id === "A") {
        for (const f of [-1, 1])
          box(
            cream,
            x,
            2.04,
            -1.23 + 0.073 * f,
            0.012,
            0.36,
            0.048,
          ).rotation.x = -0.4 * f;
        box(cream, x, 2, -1.23, 0.012, 0.043, 0.18);
      } else if (id !== "B") {
        const digit = ["", "bc", "abdeg", "abcdg", "bcfg"][+id];
        for (const [k, i] of ["a", "g", "d"].entries())
          if (digit.includes(i))
            box(cream, x, 2.2 - k * 0.16, -1.23, 0.012, 0.038, 0.19);
        for (const [k, i] of ["b", "c", "f", "e"].entries())
          if (digit.includes(i))
            box(
              cream,
              x,
              2.12 - (k % 2) * 0.16,
              -1.23 + sign * (k < 2 ? 0.085 : -0.085),
              0.012,
              0.175,
              0.04,
            );
      } else {
        // Mirror the lettering for viewers on either side of the stop.
        const stroke = (y: number, z: number, dy: number, dz: number) => {
          box(
            cream,
            x,
            2.04 + y + dy / 2,
            -1.23 + sign * (z + dz / 2),
            0.012,
            Math.hypot(dy, dz) + 0.008,
            0.049,
          ).rotation.x = Math.atan2(sign * dz, dy);
        };
        stroke(-0.172, -0.09, 0.344, 0);
        for (let j = -1; j <= 1; j++) stroke(j * 0.157, -0.105, 0, 0.132);
        for (const j of [-1, 1]) {
          const radius = j === 1 ? 0.077 : 0.088;
          for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 8,
              b = ((i + 1) * Math.PI) / 8;
            stroke(
              j * 0.079 + 0.079 * Math.cos(a),
              0.026 + radius * Math.sin(a),
              0.079 * (Math.cos(b) - Math.cos(a)),
              radius * (Math.sin(b) - Math.sin(a)),
            );
          }
        }
      }
    }
    return batch("shuttle-stop-" + id);
  }
  return (l: RideLine | undefined, fraction: number) => {
    const next = l ? l.track.join(",") + ":" + l.stops?.join(",") : "";
    if (next !== key) {
      car?.dispose();
      car = undefined;
      axles = [];
      stops.forEach((s) => s.dispose());
      stops = [];
      key = next;
      if (l) {
        centres = l.track.map((n) => position(n).clone());
        angles = centres.map((v, i) => {
          const t = centres[i + 1] ?? v;
          const f = centres[i - 1] ?? v;
          return Math.atan2(t.x - f.x, t.z - f.z);
        });
        const cells = stopsOf(l);
        stops = cells.map((n, i) => {
          const s = station(stopName(i, cells.length));
          s.position.copyFrom(position(n));
          s.rotation.y = angles[l.track.indexOf(n)];
          return s;
        });
        build();
      }
    }
    if (!car || !l) return;
    const progress =
      (l.at + (l.mode === "行駛" ? fraction * l.direction : 0)) / travelTicks;
    const metres = progress * pitch;
    const from = Math.min(Math.floor(progress), centres.length - 2),
      local = progress - from;
    const delta = angles[from + 1] - angles[from];
    yaw = angles[from] + local * Math.atan2(Math.sin(delta), Math.cos(delta));
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    V.LerpToRef(centres[from], centres[from + 1], local, car.position);
    car.position.addInPlaceFromFloats(-c * 0.54, 0, s * 0.54);
    car.rotation.y = yaw;
    for (const axle of axles) axle.rotation.x = metres / 0.253;
    return {
      yaw,
      position: car.position,
      seat(i: number, h: number) {
        const d = (i - 1.5) * 0.61;
        return car!.position.add(
          new V(s * d - c * 0.085, 0.88 - 0.866 * h, c * d + s * 0.085),
        );
      },
    };
  };
}
