import type { Mesh, Scene, Vector3 } from "@babylonjs/core";
import { transitMesh } from "./transitMesh.ts";
import { cargo } from "./depot.ts";
import { gate, type World } from "./world.ts";

// A raised loading bay immediately outside the gate, with two six-crate racks.
export function depotView(
  scene: Scene,
  dynamic: boolean,
  position: (p: number) => Vector3,
) {
  let shed: Mesh | undefined;
  const pallets: Mesh[] = [];
  function build() {
    const { box, batch, round } = transitMesh(scene, dynamic);
    const pine = "214942",
      wood = "925535",
      brass = "dfa754",
      beam = "573929",
      charcoal = "253135";
    box("64564a", 0, -0.75, 0, 3.75, 1.6, 1.85);
    for (let i = -9; i <= 9; i++)
      box(i % 2 ? "a77a4d" : "976642", i * 0.199, 0.095, 0, 0.19, 0.11, 1.84);
    for (const x of [-1.76, 0, 1.76]) {
      for (const z of [-0.76, 0.76]) {
        box(beam, x, 1.2, z, 0.115, 2.3, 0.115);
        box(charcoal, x, 0.3, z, 0.16, 0.38, 0.16);
        box(brass, x, 0.48, z, 0.17, 0.043, 0.17);
      }
      for (const sign of [-1, 1])
        box(wood, x, 2.01, 0.71 * sign, 0.1, 0.56, 0.09).rotation.x =
          -sign * 0.72;
    }
    for (let i = -12; i <= 12; i++)
      box(
        i % 2 ? "73513a" : "704833",
        i * 0.14,
        1.19,
        -0.76,
        0.132,
        2.05,
        0.06,
      );
    for (const x of [-0.88, 0.88]) {
      for (const y of [0.24, 1.08]) {
        box(wood, x, y, -0.08, 1.64, 0.1, 1.01);
        box(brass, x, y, 0.44, 1.64, 0.03, 0.018);
      }
      for (let n = 0; n < 3; n++)
        box("fff1ba", x - 0.11 + n * 0.11, 2.12, 0.84, 0.07, 0.15, 0.024);
      round("f9cd81", x, 1.99, 0.66, 0.15, 0.09);
    }
    for (const z of [-0.8, 0.8]) box(beam, 0, 2.12, z, 3.83, 0.23, 0.13);
    box(pine, 0, 2.35, 0, 4, 0.13, 2.27).rotation.x = 0.16;
    for (let n = -8; n <= 8; n++)
      box("3a6d5b", n * 0.237, 2.43, 0, 0.036, 0.04, 2.28).rotation.x = 0.16;
    box(brass, 0, 2.16, 1.13, 4, 0.06, 0.048);
    const body = batch("入口倉・裝卸棚");
    body.receiveShadows = true;
    for (let n = 0; n < 12; n++) {
      const x = ((n % 3) - 1) * 0.5 + (n % 6 < 3 ? -0.87 : 0.87),
        y = 0.57 + 0.84 * Math.floor(n / 6);
      for (const z of [-0.38, 0.37]) {
        for (let i = -1; i <= 1; i++)
          box(i ? "c8894d" : "b2713c", x, y + i * 0.154, z, 0.45, 0.14, 0.048);
        for (const d of [-0.17, 0.17])
          box(beam, x + d, y, z * 1.09, 0.046, 0.51, 0.041);
        box(n % 3 ? "dfcc95" : "b0bf87", x, y, z * 1.1, 0.22, 0.117, 0.022);
      }
      box("73472b", x, y, 0, 0.42, 0.44, 0.71);
      for (let i = -1; i <= 1; i++)
        box("e7ac68", x + i * 0.146, y + 0.23, 0, 0.132, 0.046, 0.78);
      const crate = batch("寄售箱");
      crate.parent = body;
      pallets.push(crate);
    }
    return body;
  }
  return (w: World) => {
    if (!w.depot) {
      shed?.setEnabled(false);
      return;
    }
    const mesh = (shed ??= build());
    mesh.setEnabled(true);
    mesh.position.copyFrom(position(gate));
    mesh.position.z -= 2.56;
    const available = w.depot.stock - cargo(w);
    for (const [i, box] of pallets.entries()) box.setEnabled(i < available);
  };
}
