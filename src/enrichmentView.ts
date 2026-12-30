import { baskingStone } from "./baskingStone.ts";
import {
  type Scene,
  MeshBuilder,
  type Material,
  type Vector3,
  type InstancedMesh,
  type Mesh,
} from "@babylonjs/core";
import { transitMesh } from "./transitMesh.ts";
import { playTime, remaining, playAction, type Toy } from "./enrichment.ts";
import type { World } from "./world.ts";
const timber = "985635",
  end = "dca567",
  brass = "e6ad3c",
  cord = "fbe8bb",
  sea = "238585",
  blue = "153e4a";
export function enrichmentView(
  scene: Scene,
  dynamic: boolean,
  position: (p: number) => Vector3,
  contact: Material,
) {
  const { box, round, batch } = transitMesh(scene, dynamic);
  const models = new Map<Toy, Mesh>();
  function make(kind: Toy) {
    if (kind === "曬背石灘") {
      const stone = baskingStone(scene, dynamic);
      stone.isVisible = false;
      stone.receiveShadows = true;
      models.set(kind, stone);
      return stone;
    }
    if (kind === "浮環") {
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        const d = i % 4 === 0 ? cord : i % 4 === 1 ? brass : sea;
        box(
          d,
          0.34 * Math.sin(a),
          0,
          0.34 * Math.cos(a),
          0.158,
          0.094,
          0.12,
        ).rotation.y = a;
        box(
          d,
          0.34 * Math.sin(a),
          0.045,
          0.34 * Math.cos(a),
          0.15,
          0.035,
          0.078,
        ).rotation.y = a;
      }
      for (const sign of [-1, 1]) {
        round(blue, sign * 0.34, -0.14, 0, 0.031, 0.23);
        round(brass, sign * 0.34, -0.255, 0, 0.13, 0.15);
      }
    } else if (kind === "滾筒益智盒") {
      round(end, 0, 0, 0, 0.54, 0.77, true);
      for (const side of [-1, 1]) {
        round(sea, 0.38 * side, 0, 0, 0.595, 0.087, true);
        round(blue, 0.425 * side, 0, 0, 0.278, 0.046, true);
        round(brass, 0.466 * side, 0, 0, 0.116, 0.075, true);
      }
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5;
        box(
          i % 2 ? timber : brass,
          0,
          0.27 * Math.cos(a),
          0.27 * Math.sin(a),
          0.674,
          0.049,
          0.126,
        ).rotation.x = a;
        if (i % 2)
          round(
            blue,
            0.13 * Math.sin(a),
            0.288 * Math.cos(a),
            0.288 * Math.sin(a),
            0.079,
            0.025,
          ).rotation.x = a;
      }
    } else {
      round(timber, 0, 0.067, 0, 0.897, 0.18);
      round(end, 0, 0.164, 0, 0.844, 0.047);
      round("4b3826", 0, 0.194, 0, 0.698, 0.026);
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        box(
          i % 2 ? end : timber,
          0.407 * Math.sin(a),
          0.14,
          0.407 * Math.cos(a),
          0.156,
          0.197,
          0.076,
        ).rotation.y = a;
        const blade = box(
          i % 2 ? "98b140" : "498533",
          0.157 * Math.sin(a),
          0.236,
          0.157 * Math.cos(a),
          0.075,
          0.028,
          0.223,
        );
        blade.rotation.set(-0.56, a, 0.19);
        round(
          i % 2 ? "e68f44" : "a8c94f",
          0.204 * Math.cos(a),
          0.29,
          0.196 * Math.sin(a),
          0.071,
          0.082,
        );
      }
    }
    const m = batch(kind);
    m.isVisible = false;
    m.receiveShadows = true;
    models.set(kind, m);
    return m;
  }
  const active = new Map<number, InstancedMesh>();
  const shadows = new Map<number, Mesh>();
  let source: World["enrichment"];
  return function (w: World, fraction: number) {
    if (source !== w.enrichment) {
      for (const mesh of active.values()) mesh.dispose();
      active.clear();
      for (const shadow of shadows.values()) shadow.dispose();
      shadows.clear();
      source = w.enrichment;
      for (const [key, s] of Object.entries(source ?? {})) {
        const p = Number(key),
          m = (models.get(s.kind) ?? make(s.kind)).createInstance("富化 " + p);
        m.isVisible = true;
        m.isPickable = false;
        active.set(p, m);
        if (s.kind !== "浮環" && s.kind !== "曬背石灘") {
          const shadow = MeshBuilder.CreateGround(
            "toy shadow",
            { width: 1.42, height: 1.1 },
            scene,
          );
          shadow.material = contact;
          shadow.alphaIndex = 4;
          if (dynamic) shadow.renderingGroupId = 1;
          shadow.isPickable = false;
          shadows.set(p, shadow);
        }
      }
    }
    if (!source) return;
    const users = new Map<number, number>();
    for (const a of w.animals)
      if (playAction(source[a.p], a))
        users.set(a.p, (playTime - a.timer + fraction) / playTime);
    for (const [p, m] of active) {
      if (source[p].kind === "曬背石灘") {
        m.position.copyFrom(position(p));
        m.rotation.y = p * 2.4;
        continue;
      }
      const site = source[p],
        floating = site.kind === "浮環",
        roller = site.kind === "滾筒益智盒";
      const f = users.get(p) ?? 0,
        s = Math.sin(Math.PI * f),
        wave = s * Math.sin(f * 4 * Math.PI);
      const t = (w.time + fraction) * 0.12 + p;
      const offset = (floating ? 0.59 : 0.94) - s * 0.055;
      m.position.copyFrom(position(p));
      m.position.x -= offset;
      m.position.z += offset + (roller ? wave * 0.153 : 0);
      const shadow = shadows.get(p);
      if (shadow) {
        shadow.position.copyFrom(m.position);
        shadow.position.y += 0.017;
        shadow.rotation.y = 0.785;
      }
      m.position.y += floating
        ? 0.061 + 0.025 * Math.sin(t) + s * 0.046
        : roller
          ? 0.29
          : 0.005;
      m.rotation.set(
        roller
          ? wave * 0.843
          : floating
            ? 0.105 * Math.sin(t) + wave * 0.37
            : wave * 0.075,
        0.785 + wave * 0.12,
        remaining(site) ? 0 : 0.42,
      );
    }
  };
}
