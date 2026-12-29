import { type Mesh, type Scene, Vector3 as V } from "@babylonjs/core";
import { type CableLine, distance, duration } from "./cable.ts";
import { transitMesh } from "./transitMesh.ts";

const brass = "e8b35c",
  ivory = "fff2d2",
  iron = "253841",
  wood = "a56939",
  rubber = "242823",
  teal = "157477",
  red = "ba4a32";
const sides = [-1, 1];
const smooth = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));
const sag = (u: number) => 3.6 * u * (1 - u);
const floor = 9.9,
  arm = 3.12,
  lane = 0.79;
export function cableYaw(l: CableLine, position: (p: number) => V) {
  const d = position(l.stops[1]).subtract(position(l.stops[0]));
  return Math.atan2(d.x, d.z);
}
export function cableView(
  scene: Scene,
  dynamic: boolean,
  position: (p: number) => V,
) {
  const { box, round, batch } = transitMesh(scene, dynamic);
  let cars: Mesh[] = [],
    towers: Mesh[] = [],
    elevators: Mesh[] = [],
    wire: Mesh | undefined,
    key = "",
    yaw = 0;
  function cabin(k: number) {
    const tint = k ? red : teal;
    const out = k ? -1 : 1;
    // Riveted skirting, tapered undertray and rounded carriage corners.
    box(iron, 0, 0.042, 0, 1.22, 0.112, 2.12);
    for (const end of sides) {
      box(tint, 0, 0.474, end * 1.095, 1.08, 0.813, 0.113);
      box(ivory, 0, 0.88, end * 1.106, 1.19, 0.102, 0.133);
      box(brass, 0, 0.176, end * 1.138, 1.16, 0.062, 0.045);
      for (const side of sides) {
        const x = side * 0.541,
          z = end * 1.037;
        round(tint, x, 0.462, z, 0.239, 0.836);
        round(iron, x, 1.398, z, 0.09, 1.1);
        round(brass, x, 1.839, z, 0.133, 0.135);
        round(ivory, x, 0.869, z, 0.24, 0.107);
        round(iron, x, 0.123, z, 0.217, 0.082);
      }
      box(iron, 0, 1.344, 1.087 * end, 0.032, 0.87, 0.047);
      box(brass, 0, 0.967, 1.11 * end, 1.16, 0.041, 0.045);
      for (let j = -2; j <= 2; j++)
        box(
          ivory,
          j * 0.089,
          0.456,
          end * 1.156,
          0.055,
          0.367 - Math.abs(j) * 0.103,
          0.018,
        ).rotation.z = -j * 0.23;
    }
    for (const side of sides) {
      box(tint, side * 0.61, 0.423, 0, 0.074, 0.694, 2.02);
      box(ivory, side * 0.616, 0.815, 0, 0.097, 0.128, 2.05);
      box(brass, side * 0.623, 0.724, 0, 0.083, 0.045, 2.06);
      box(iron, side * 0.636, 0.991, 0, 0.049, 0.045, 2.042);
      box(iron, side * 0.643, 1.931, 0, 0.052, 0.076, 2.234);
      for (const a of sides) {
        box(iron, side * 0.619, 1.419, a * 0.363, 0.044, 1.034, 0.044);
        box(brass, side * 0.645, 0.419, a * 0.363, 0.019, 0.67, 0.022);
        round(brass, side * 0.651, 0.58, a * 0.286, 0.068, 0.019, true);
      }
      for (const y of [0.23, 0.274])
        box(brass, side * 0.65, y, 0, 0.017, 0.022, 2.056);
    }
    for (let i = 0; i < 6; i++) {
      box(wood, out * (-0.48 + i * 0.094), 0.516, 0, 0.088, 0.091, 1.997);
      box(wood, out * -0.47, 0.58 + i * 0.083, 0, 0.073, 0.078, 1.997);
    }
    box(iron, 0, 1.958, 0, 1.34, 0.084, 2.322);
    for (let i = -5; i <= 5; i++)
      box(
        ivory,
        i * 0.121,
        2.098 - 0.0035 * i * i,
        0,
        0.125,
        0.089,
        2.35,
      ).rotation.z = -0.057 * i;
    for (const end of sides)
      box(tint, 0, 2.104, end * 0.821, 1.075, 0.083, 0.052);
    box(iron, 0, 2.186, 0, 0.35, 0.111, 1.36);
    for (const s of sides) {
      box(iron, 0, 2.55, 0.264 * s, 0.097, 0.926, 0.1).rotation.x = -0.618 * s;
      round(rubber, 0, arm + 0.109, s * 0.274, 0.227, 0.131, true);
      round(brass, out * 0.084, arm + 0.109, s * 0.274, 0.144, 0.053, true);
    }
    box(iron, 0, arm - 0.041, 0, 0.159, 0.139, 0.817);
    box(brass, out * 0.093, arm - 0.041, 0, 0.047, 0.063, 0.753);
    return batch(k ? "cable-vermilion" : "cable-jade");
  }
  function elevator() {
    box(iron, 0, 0.032, 0, 0.77, 0.071, 2.07);
    box(brass, 0, 0.073, 0, 0.75, 0.024, 2.03);
    for (const f of sides) {
      box(iron, 0.346, 0.84, f * 0.983, 0.054, 1.62, 0.048);
      box(teal, 0, 0.394, f * 0.98, 0.69, 0.635, 0.051);
      box(brass, 0, 0.718, f * 0.985, 0.71, 0.056, 0.065);
    }
    box(iron, 0.34, 1.04, 0, 0.073, 0.063, 1.99);
    box(brass, 0.34, 0.62, 0, 0.053, 0.056, 1.99);
    return batch("cable-elevator");
  }
  function tower(i: number, base: number) {
    const h = floor - base;
    const tint = i ? red : teal;
    // Leave the central 2.4 m wide road open. Truss braces start above
    // the clearance of the low-floor road shuttle.
    for (const s of sides) {
      for (const end of sides) {
        const x = 1.253 * s,
          z = 1.182 * end;
        box(iron, x, h / 2, z, 0.119, h, 0.122);
        box(tint, x, 0.486, z, 0.238, 0.903, 0.235);
        box(brass, x, 0.934, z, 0.257, 0.088, 0.257);
        box(iron, s * 1.54, h + 1.59, z, 0.103, 3.24, 0.114);
      }
      const rise = (h - 2.65) / 3;
      for (let j = 0; j < 3; j++) {
        if (s > 0) continue;
        box(tint, s * 1.244, 2.65 + j * rise, 0, 0.141, 0.131, 2.516);
        for (const d of sides)
          box(
            iron,
            s * 1.248,
            2.65 + (j + 0.5) * rise,
            0,
            0.087,
            Math.hypot(rise, 2.31),
            0.083,
          ).rotation.x = d * Math.atan2(2.31, rise);
      }
      box(tint, 0, h - 0.166, s * 1.374, 3.243, 0.258, 0.14);
      box(iron, 0, h + 3.263, s * 1.257, 3.167, 0.14, 0.157);
      box(brass, s * 1.55, h - 0.07, 0, 0.077, 0.088, 2.834);
      box(tint, s * 1.548, h + 0.927, 0, 0.073, 0.12, 2.696);
      for (const e of [-1, -0.5, 0, 0.5, 1])
        box(iron, s * 1.544, h + 0.442, e * 1.27, 0.047, 0.949, 0.047);
    }
    box(wood, -0.49, h - 0.071, 0, 2.11, 0.125, 2.719);
    box(wood, 1.472, h - 0.071, 0, 0.145, 0.125, 2.719);
    for (const f of sides)
      box(wood, 0.98, h - 0.071, f * 1.23, 0.86, 0.125, 0.266);
    box(tint, 0, h + 3.381, 0, 3.239, 0.142, 2.828);
    for (const s of sides)
      box(ivory, 0, h + 3.582, 0.699 * s, 3.318, 0.112, 1.47).rotation.x =
        s * 0.19;
    // Station number on the outward-facing beam.
    const side = i ? 1 : -1;
    box(iron, 0, h - 0.49, 1.413 * side, 0.88, 0.827, 0.146);
    for (let j = 0; j <= i; j++)
      box(
        brass,
        (j - 0.5 * i) * 0.211,
        h - 0.491,
        1.51 * side,
        0.121,
        0.483,
        0.082,
      );
    return batch(i ? "cable-station-B" : "cable-station-A");
  }
  function ropes(d: number) {
    for (const s of sides)
      for (let j = 0; j < 24; j++) {
        const a = sag(j / 24),
          b = sag((j + 1) / 24);
        box(
          rubber,
          s * lane,
          floor + arm - (a + b) / 2,
          (d * (j + 0.5)) / 24,
          0.052,
          0.052,
          Math.hypot(d / 24, b - a) + 0.004,
        ).rotation.x = Math.atan2(b - a, d / 24);
      }
    return batch("cable-ropes");
  }
  return (l: CableLine | undefined, frac: number) => {
    const next = l ? l.stops.map((p) => p + ":" + position(p).y).join("/") : "";
    if (key !== next) {
      key = next;
      wire?.dispose();
      wire = undefined;
      for (const mesh of [...cars, ...towers, ...elevators]) mesh.dispose();
      cars = [];
      towers = [];
      elevators = [];
      if (l) {
        yaw = cableYaw(l, position);
        for (let i = 0; i < 2; i++) {
          const pos = position(l.stops[i]),
            base = tower(i, pos.y);
          base.position.copyFrom(pos);
          base.rotation.y = yaw;
          towers.push(base);
          const lift = elevator();
          lift.rotation.y = yaw;
          lift.position.set(
            pos.x + 0.976 * Math.cos(yaw),
            pos.y,
            pos.z - 0.976 * Math.sin(yaw),
          );
          elevators.push(lift);
          const car = cabin(i);
          car.rotation.y = yaw;
          cars.push(car);
        }
        wire = ropes(distance(l));
        wire.rotation.y = yaw;
        wire.position.copyFrom(towers[0].position);
        wire.position.y = 0;
      }
    }
    if (!l) return;
    const time =
      l.elapsed + (l.mode === "運行" ? frac : l.mode === "折返" ? -frac : 0);
    // The outer shaft serves both berths. During the middle of a trip
    // the empty lifts rise to meet incoming passengers or return downstairs.
    const span = duration(l),
      boarding = Math.min(12, span * 0.23);
    const u = smooth((time - boarding) / (span - 2 * boarding));
    const level = smooth(Math.min(time, span - time) / boarding);
    const rising = time <= span / 2;
    for (const [i, lift] of elevators.entries()) {
      const ground = towers[i].position.y;
      const start = l.riders[i].length ? 1 : 0,
        end = l.riders[1 - i].length ? 1 : 0;
      const load = start + (end - start) * u;
      lift.position.y = ground + (floor - ground - 0.118) * level * load;
    }
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    for (const [i, car] of cars.entries()) {
      const a = i === l.side ? u : 1 - u,
        off = i ? -lane : lane;
      V.LerpToRef(towers[0].position, towers[1].position, a, car.position);
      car.position.x += off * c;
      car.position.z -= off * s;
      car.position.y = floor - sag(a);
    }
    return {
      cars,
      seat(id: number, h: number) {
        for (const i of [0, 1]) {
          const n = l.riders[i].indexOf(id);
          if (n < 0) continue;
          const k = i === l.side ? 0 : 1;
          if (level < 1) {
            const lift = elevators[rising ? i : 1 - i];
            const step = (n - 1) * 0.643;
            return {
              standing: true,
              yaw: yaw - Math.PI / 2,
              position: lift.position.add(new V(s * step, 0.086, c * step)),
            };
          }
          const f = (n - 1) * 0.649,
            o = k ? 0.141 : -0.141;
          return {
            standing: false,
            yaw: yaw + ((k ? -1 : 1) * Math.PI) / 2,
            position: cars[k].position.add(
              new V(s * f + c * o, 0.611 - 0.866 * h, c * f - s * o),
            ),
          };
        }
      },
    };
  };
}
