import {carrierMesh,deckLength,type Cart} from "./carrierMesh.ts";
import type {Vehicle} from "./escortVehicle.ts";
import {
  Mesh,
  VertexData,
  Color3,
  StandardMaterial,
  type Scene,
  type TransformNode,
} from "@babylonjs/core";

// Elliptical sections, in metres relative to the segment pivot. Each outfit
// shares a torso, upper/lower legs and arms across the whole visitor pool.
type Section = [number, number, number, number?, number?];
export function visitors(scene: Scene, dynamic: boolean) {
  const fabric = new StandardMaterial("field clothes", scene);
  fabric.specularColor = new Color3(0.065, 0.062, 0.058);
  const sources = new Map<string, Mesh>();
  function source(
    style: number,
    kind: string,
    near: boolean,
    distant: boolean,
  ) {
    const key =
      style + ":" + kind + (near ? "-near" : distant ? "-vista" : "-far");
    const existing = sources.get(key);
    if (existing) return existing;
    const clothes = [
      "b75334",
      "c4a450",
      "39716c",
      "5a7d99",
      "46775d",
      "283f61",
      "dceee6",
      "ed7439",
      "43af9c",
      "4366ac",
      "deb066",
      "ef7944",
    ][style];
    const pants = [
      "414952",
      "595646",
      "8d795e",
      "303c48",
      "544e34",
      "27354d",
      "3e746d",
      "2a4658",
      "25444b",
      "343752",
      "243a4c",
      "204944",
    ][style];
    const skin = [
      "a5603c",
      "d99669",
      "804431",
      "e0a47e",
      "c5885e",
      "cb8657",
      "a66545",
      "bb7f54",
      "995234",
      "b7744c",
      "be8052",
      "b77853",
    ][style];
    const hair = [
      "342723",
      "5c3e27",
      "2f2422",
      "292327",
      "2f241c",
      "2b2521",
      "251e1d",
      "2e2118",
      "212120",
      "302827",
      "402c20",
      "34221c",
    ][style];
    const trim = "e4dbc3",
      boot = "46362c";
    const pos: number[] = [],
      idx: number[] = [],
      colors: number[] = [],
      normals: number[] = [];
    function loft(hex: string, profile: Section[], n = near ? 14 : 6) {
      const tone = Color3.FromHexString("#" + hex);
      const rectangular = n === 4 && Object.hasOwn(deckLength,kind);
      const factor = rectangular ? Math.SQRT2 : 1;
      for (let i = 0; i < profile.length; i++) {
        const [y, w, d, z = 0, x = 0] = profile[i],
          base = pos.length / 3;
        for (let j = 0; j < n; j++) {
          const a = ((j+(rectangular ? 0.5 : 0)) * 2 * Math.PI) / n;
          pos.push(x + factor*w * Math.sin(a), y, z + factor*d * Math.cos(a));
          const k = 0.9 + (0.1 * i) / profile.length;
          colors.push(tone.r * k, tone.g * k, tone.b * k, 1);
          if (i) {
            const l = base + j,
              r = base + ((j + 1) % n);
            idx.push(l - n, l, r, r, r - n, l - n);
          }
        }
      }
    }
    if(kind in deckLength)carrierMesh(kind as Cart,loft,distant);
    else if(kind==="roller"){
      loft("19262a",[[-.07,0,0],[-.069,.134,.134],[-.042,.156,.156],[.042,.156,.156],[.069,.134,.134],[.07,0,0]],16);
      for(const sign of [-1,1]){
        loft("bdbda9",[[sign*.074,0,0],[sign*.074,.092,.092],[sign*.079,.092,.092],[sign*.079,0,0]],12);
        loft("ea9733",[[sign*.08,0,0,.052],[sign*.08,.021,.021,.052],[sign*.086,.021,.021,.052],[sign*.086,0,0,.052]],8);
      }
    }else if(kind==="transport"){
      // Rigid ventilated carrier with a recessed mesh door and reflective belt.
      const depth=.56;
      loft("214744",[[.64,0,0,depth],[.64,.31,.22,depth],[.69,.35,.25,depth],[.87,.35,.25,depth],[.88,0,0,depth]],12);
      loft("e3d5ac",[[.86,.36,.26,depth],[.91,.36,.26,depth],[1.09,.30,.21,depth],[1.11,0,0,depth]],12);
      loft("f29a38",[[.855,.365,.265,depth],[.89,.365,.265,depth]],12);
      if(!distant){
        loft("163331",[[.68,.168,.033,.792],[.88,.17,.034,.793],[1.045,.137,.027,.758]],12);
        for(let i=-3;i<=3;i++){
          const x=i*.035;
          loft("b2c9bb",[[.69,.006,.006,.823,x],[.88,.006,.006,.83,x],[1.05,.006,.006,.788,x]],5);
        }
        for(const sign of [-1,1])for(let i=-2;i<=2;i++){
          const z=.56+i*.056;
          loft("283e39",[[.94,.012,.017, z,sign*(.351-.012*i*i)],[1.045,.012,.017,z,sign*(.32-.012*i*i)]],6);
        }
      }
    }else if (distant && kind !== "slicker") {
      // Same limb pivots, stride, bend and wrist reach as the close meshes.
      // Keep separate colour boundaries and the extrema of each silhouette.
      if (kind === "body") {
        loft(
          pants,
          [
            [0.75, 0.1, 0.07],
            [0.82, 0.18, 0.135],
            [0.95, 0.16, 0.11],
          ],
          5,
        );
        loft(
          clothes,
          [
            [0.9, 0.187, 0.14],
            [1.06, 0.16, 0.124],
            [1.34, 0.218, 0.132],
            [1.422, 0.072, 0.065],
          ],
          6,
        );
        loft(
          skin,
          [
            [1.39, 0.065, 0.07],
            [1.51, 0.082, 0.095, 0.028],
            [1.64, 0.1, 0.112],
          ],
          5,
        );
        loft(
          hair,
          [
            [1.586, 0.1, 0.096, -0.017],
            [1.699, 0.102, 0.114],
            [1.75, 0.005, 0.005],
          ],
          5,
        );
        if (style === 0 || style === 2)
          loft(
            trim,
            [
              [1.62, 0.1, 0.12],
              [1.64, 0.165, 0.2, 0.018],
              [1.66, 0.11, 0.13],
              [1.758, 0.062, 0.074],
            ],
            6,
          );
        if (style !== 1)
          loft(
            "665141",
            [
              [0.99, 0.115, 0.073, -0.142],
              [1.25, 0.168, 0.099, -0.155],
              [1.38, 0.08, 0.05, -0.12],
            ],
            5,
          );
        if (style >= 4)
          loft(
            trim,
            [
              [1.16, 0.189, 0.139],
              [1.21, 0.195, 0.14],
            ],
            6,
          );
      } else if (kind === "arm") {
        loft(
          style === 6 ? "68c1bf" : skin,
          [
            [-0.748, 0.035, 0.046, 0.093],
            [-0.45, 0.05, 0.055, 0.02],
            [-0.2, 0.058, 0.056],
          ],
          5,
        );
        loft(
          clothes,
          [
            [-0.236, 0.08, 0.08],
            [0, 0.084, 0.095],
            [0.062, 0.012, 0.015],
          ],
          5,
        );
      } else if (kind === "thigh") {
        loft(
          pants,
          [
            [-0.455, 0.071, 0.082],
            [-0.11, 0.098, 0.111],
            [0.049, 0.079, 0.073],
          ],
          5,
        );
      } else {
        loft(
          pants,
          [
            [-0.367, 0.068, 0.07],
            [-0.23, 0.058, 0.071, -0.012],
            [0.049, 0.07, 0.08],
          ],
          5,
        );
        loft(
          boot,
          [
            [-0.448, 0.077, 0.147, 0.053],
            [-0.386, 0.074, 0.142, 0.05],
            [-0.322, 0.056, 0.057],
          ],
          5,
        );
      }
    } else if (kind === "body") {
      loft(pants, [
        [0.75, 0.1, 0.07],
        [0.81, 0.18, 0.135],
        [0.91, 0.18, 0.125],
        [0.98, 0.15, 0.1],
      ]);
      loft(clothes, [
        [0.9, 0.16, 0.12],
        [0.91, 0.188, 0.14],
        [0.95, 0.185, 0.143],
        [1.02, 0.157, 0.122],
        [1.18, 0.177, 0.129],
        [1.29, 0.202, 0.139, 0.014],
        [1.377, 0.218, 0.105],
        [1.42, 0.118, 0.085],
        [1.423, 0.069, 0.06],
      ]);
      loft(skin, [
        [1.38, 0.075, 0.075],
        [1.51, 0.065, 0.07, 0.01],
      ]);
      loft(skin, [
        [1.46, 0.035, 0.041, 0.05],
        [1.49, 0.071, 0.084, 0.037],
        [1.55, 0.091, 0.102, 0.017],
        [1.62, 0.095, 0.114, 0.003],
        [1.7, 0.073, 0.083],
        [1.73, 0.004, 0.004],
      ]);
      loft(hair, [
        [1.515, 0.069, 0.06, -0.057],
        [1.603, 0.098, 0.089, -0.036],
        [1.64, 0.105, 0.121],
        [1.697, 0.098, 0.108],
        [1.735, 0.059, 0.066],
        [1.75, 0.001, 0.001],
      ]);
      if (style === 0 || style === 2) {
        loft(trim, [
          [1.623, 0.099, 0.12],
          [1.63, 0.165, 0.2, 0.018],
          [1.64, 0.161, 0.198, 0.018],
          [1.647, 0.116, 0.128],
          [1.749, 0.092, 0.097],
          [1.758, 0.001, 0.001],
        ]);
        loft(pants, [
          [1.65, 0.117, 0.13],
          [1.68, 0.112, 0.125],
        ]);
      }
      if (near) {
        loft(
          skin,
          [
            [1.534, 0.009, 0.009, 0.117],
            [1.544, 0.018, 0.021, 0.121],
            [1.594, 0.007, 0.007, 0.104],
          ],
          8,
        );
        for (const s of [-1, 1]) {
          loft(
            "312c29",
            [
              [1.559, 0.025, 0.01, 0.106, s * 0.044],
              [1.572, 0.041, 0.018, 0.102, s * 0.044],
              [1.598, 0.04, 0.015, 0.103, s * 0.044],
              [1.603, 0.012, 0.005, 0.101, s * 0.044],
            ],
            8,
          );
          loft(
            skin,
            [
              [1.515, 0.009, 0.008, 0, s * 0.091],
              [1.56, 0.019, 0.022, 0, s * 0.091],
              [1.586, 0.005, 0.005, 0, s * 0.091],
            ],
            8,
          );
        }
        loft(
          "713e34",
          [
            [1.505, 0.021, 0.004, 0.12],
            [1.511, 0.026, 0.004, 0.12],
          ],
          8,
        );
      }
      if (near) {
        // Collar, contrasting shirt placket, snap studs and field pass.
        loft(style === 1 ? pants : trim, [
          [1.394, 0.148, 0.098],
          [1.432, 0.097, 0.087],
          [1.458, 0.092, 0.087],
          [1.46, 0.075, 0.071],
        ]);
        loft(
          pants,
          [
            [0.935, 0.017, 0.009, 0.14],
            [1.036, 0.016, 0.008, 0.12],
            [1.18, 0.014, 0.009, 0.128],
            [1.29, 0.015, 0.009, 0.151],
            [1.418, 0.016, 0.01, 0.084],
          ],
          6,
        );
        for (const [y, d] of [
          [1.036, 0.13],
          [1.18, 0.138],
          [1.29, 0.161],
          [1.36, 0.128],
        ])
          loft(
            trim,
            [
              [y - 0.005, 0.005, 0.004, d],
              [y, 0.008, 0.006, d],
              [y + 0.005, 0.005, 0.004, d],
            ],
            6,
          );
        loft(
          trim,
          [
            [1.206, 0.046, 0.012, 0.123, -0.084],
            [1.269, 0.046, 0.012, 0.136, -0.084],
          ],
          8,
        );
        loft(
          "254a43",
          [
            [1.251, 0.047, 0.012, 0.137, -0.084],
            [1.271, 0.047, 0.012, 0.137, -0.084],
          ],
          8,
        );
        if (style === 3) {
          loft(hair, [
            [1.279, 0.024, 0.021, -0.178],
            [1.339, 0.061, 0.064, -0.164],
            [1.48, 0.049, 0.049, -0.147],
            [1.61, 0.065, 0.05, -0.11],
          ]);
          loft(clothes, [
            [1.48, 0.055, 0.05, -0.15],
            [1.497, 0.055, 0.05, -0.15],
          ]);
        }
      }
      if (style >= 4) {
        loft(style === 10 ? "263d53" : style === 6 ? "1b8884" : "efaf35", [
          [1.09, 0.204, 0.15],
          [1.14, 0.201, 0.152],
        ]);
        loft(style === 6 ? "5bac9e" : "d7b67c", [
          [1.635, 0.246, 0.225],
          [1.656, 0.221, 0.21],
          [1.668, 0.132, 0.131],
          [1.748, 0.112, 0.112],
          [1.772, 0.03, 0.03],
        ]);
        loft(style === 6 ? "dbeae3" : "efa732", [
          [1.1, 0.146, 0.037, -0.225],
          [1.16, 0.153, 0.04, -0.225],
        ]);
      }
      if (style === 6 && near) {
        // Teal field medic patch on the chest and reflective pack panel.
        for (const [depth, offset] of [
          [0.149, 0.067],
          [-0.294, 0],
        ]) {
          loft(
            depth > 0 ? "137b73" : "e7f3e6",
            [
              [1.196 + (depth < 0 ? -0.13 : 0), 0.066, 0.011, depth, offset],
              [1.3 + (depth < 0 ? -0.13 : 0), 0.066, 0.012, depth, offset],
            ],
            8,
          );
          const base = depth > 0 ? 1.249 : 1.119;
          for (const [rx, dy] of [
            [0.012, 0.042],
            [0.043, 0.012],
          ])
            loft(
              depth > 0 ? "effffa" : "14776e",
              [
                [base - dy, rx, 0.008, depth * 1.11, offset],
                [base + dy, rx, 0.008, depth * 1.11, offset],
              ],
              8,
            );
        }
      }
      if (style !== 1) {
        if (near) {
          loft(pants, [
            [1.024, 0.061, 0.023, -0.228],
            [1.046, 0.111, 0.041, -0.24],
            [1.164, 0.118, 0.044, -0.245],
            [1.186, 0.104, 0.042, -0.237],
          ]);
          loft(trim, [
            [1.153, 0.117, 0.044, -0.247],
            [1.164, 0.12, 0.045, -0.247],
          ]);
          loft(clothes, [
            [1.249, 0.15, 0.093, -0.167],
            [1.27, 0.17, 0.1, -0.161],
            [1.361, 0.136, 0.079, -0.139],
            [1.385, 0.063, 0.039, -0.121],
          ]);
          for (const side of [-1, 1]) {
            loft(
              "332e25",
              [
                [1.2, 0.017, 0.008, -0.246, 0.068 * side],
                [1.315, 0.018, 0.017, -0.231, 0.068 * side],
              ],
              6,
            );
            loft(
              "d2a15e",
              [
                [1.212, 0.019, 0.009, -0.257, 0.068 * side],
                [1.237, 0.019, 0.01, -0.257, 0.068 * side],
              ],
              6,
            );
          }
        }
        loft("665141", [
          [0.98, 0.102, 0.057, -0.14],
          [1, 0.16, 0.08, -0.161],
          [1.26, 0.168, 0.099, -0.155],
          [1.36, 0.135, 0.073, -0.135],
          [1.379, 0.074, 0.036, -0.126],
        ]);
        for (const s of [-1, 1])
          loft(
            "53443b",
            [
              [1.05, 0.015, 0.015, 0.085, s * 0.117],
              [1.25, 0.02, 0.014, 0.129, s * 0.113],
              [1.4, 0.02, 0.026, 0.066, s * 0.111],
              [1.423, 0.021, 0.032, 0, s * 0.11],
              [1.32, 0.018, 0.036, -0.132, s * 0.105],
            ],
            6,
          );
      }
    } else if (kind === "slicker") {
      // Short waterproof shoulder cape and sloping brim clear the existing
      // backpacks and field hats. The free forearms still reach the counter.
      const coat = [
        "e2a538",
        "447e81",
        "aa553a",
        "64799c",
        "b69145",
        "d9a12c",
        "148c84",
        "e57435",
      "288d80",
      "415fa0",
      "a06832",
      "328879",
      ][style];
      loft(coat, [
        [1.196, 0.337, 0.295, -0.049],
        [1.209, 0.341, 0.296, -0.049],
        [1.302, 0.346, 0.274, -0.042],
        [1.389, 0.316, 0.226, -0.03],
        [1.411, 0.258, 0.188, -0.024],
        [1.442, 0.135, 0.128, -0.018],
        [1.473, 0.107, 0.114, -0.018],
      ]);
      loft(trim, [
        [1.227, 0.341, 0.294, -0.049],
        [1.242, 0.339, 0.293, -0.049],
      ]);
      loft(coat, [
        [1.611, 0.22, 0.255, 0.018],
        [1.625, 0.224, 0.256, 0.018],
        [1.686, 0.133, 0.158, 0.012],
        [1.748, 0.114, 0.122],
        [1.78, 0.073, 0.087],
        [1.788, 0.001, 0.001],
      ]);
      if (near)
        loft(pants, [
          [1.683, 0.141, 0.166, 0.012],
          [1.702, 0.132, 0.156, 0.01],
        ]);
    } else if (kind === "arm") {
      if (style === 6)
        loft("68c1bf", [
          [-0.757, 0.018, 0.027, 0.093],
          [-0.697, 0.038, 0.06, 0.088],
          [-0.63, 0.037, 0.042, 0.08],
          [-0.59, 0.045, 0.05, 0.069],
        ]);
      loft(skin, [
        [-0.748, 0.016, 0.025, 0.093],
        [-0.697, 0.033, 0.055, 0.088],
        [-0.63, 0.033, 0.038, 0.08],
        [-0.45, 0.05, 0.054, 0.02],
        [-0.331, 0.042, 0.047, -0.013],
        [-0.15, 0.061, 0.059],
        [0, 0.055, 0.063],
      ]);
      loft(clothes, [
        [-0.236, 0.074, 0.078],
        [-0.226, 0.081, 0.084],
        [-0.03, 0.084, 0.097],
        [0.026, 0.074, 0.082],
        [0.062, 0.01, 0.015],
      ]);
      if (near)
        loft(
          "342f2a",
          [
            [-0.627, 0.04, 0.045, 0.075],
            [-0.604, 0.04, 0.045, 0.072],
          ],
          8,
        );
    } else if (kind === "thigh") {
      loft(pants, [
        [-0.455, 0.071, 0.082],
        [-0.32, 0.083, 0.084],
        [-0.19, 0.092, 0.103],
        [-0.055, 0.098, 0.111],
        [0.049, 0.079, 0.073],
      ]);
    } else {
      loft(pants, [
        [-0.367, 0.064, 0.068],
        [-0.36, 0.069, 0.072],
        [-0.246, 0.052, 0.066, -0.01],
        [-0.14, 0.075, 0.081, -0.016],
        [0.01, 0.07, 0.085],
        [0.049, 0.054, 0.06],
      ]);
      loft(boot, [
        [-0.425, 0.07, 0.132, 0.046],
        [-0.386, 0.074, 0.142, 0.05],
        [-0.364, 0.067, 0.124, 0.046],
        [-0.322, 0.056, 0.057],
      ]);
      loft(trim, [
        [-0.448, 0.067, 0.127, 0.053],
        [-0.443, 0.077, 0.147, 0.053],
        [-0.42, 0.077, 0.147, 0.053],
      ]);
    }
    VertexData.ComputeNormals(pos, idx, normals);
    const v = new VertexData();
    Object.assign(v, { positions: pos, indices: idx, colors, normals });
    const mesh = new Mesh(key, scene);
    v.applyToMesh(mesh);
    mesh.material = fabric;
    mesh.isVisible = false;
    mesh.isPickable = false;
    mesh.receiveShadows = true;
    if (dynamic) mesh.renderingGroupId = 1;
    sources.set(key, mesh);
    return mesh;
  }
  return function create(
    root: TransformNode,
    id: number,
    near: boolean,
    distant = false,
  ) {
    function attach(kind: string, parent: TransformNode, x = 0, y = 0) {
      const item = source(
        id === -18 ? 11 : id === -17 || id === -16 ? 10 : id === -9 ? 9 : id === -8 ? 8 : id === -7 || id === -15 ? 7 : id === -4 ? 6 : id === -2 ? 5 : id === -1 || id === -19 ? 4 : id % 4,
        kind,
        near,
        distant,
      ).createInstance("visitor-" + kind);
      item.parent = parent;
      item.position.set(x, y, 0);
      item.isPickable = false;
      return item;
    }
    const body = attach("body", root);
    const sides = [-1, 1].map((side) => {
      const hip = attach("thigh", body, side * 0.098, 0.866);
      const knee = attach("shin", hip, 0, -0.415);
      const arm = attach("arm", body, side * 0.226, 1.324);
      arm.rotation.z = side * 0.089;
      return { side, hip, knee, arm };
    });
    root.scaling.setAll(id < 0 ? 1 : 0.918 + (id % 7) * 0.02);
    let active:Vehicle|undefined,carrier:ReturnType<typeof attach>|undefined;
    const wheels:ReturnType<typeof attach>[]=[];
    function swap(mode:Vehicle|undefined){
      carrier?.dispose();
      for(const wheel of wheels)wheel.dispose();
      wheels.length=0;
      active=mode;
      if(!mode){carrier=undefined;return}
      if(mode==="提箱"){carrier=attach("transport",body);return}
      carrier=attach(mode,root);
      const length=deckLength[mode];
      for(const sign of [-1,1])for(const z of [1,length+.42]){
        const wheel=attach("roller",root,sign*(mode==="長軸車"?.774:.506),.156);
        wheel.position.z=z;
        wheel.rotation.z=Math.PI/2;
        wheels.push(wheel);
      }
    }
    let coat: ReturnType<typeof attach> | undefined;
    return function pose(
      distance: number,
      moving: boolean,
      observing: boolean,
      unload = 0,
      reach = 0,
      wet = false,
      seated = false,
      mode?:Vehicle, delivered=false, handcart=false,
    ) {
      if(mode!==active)swap(mode);
      const pushing=mode && mode!=="提箱";
      const carrying=mode==="提箱"&&!delivered;
      carrier?.setEnabled(!!pushing||carrying);
      for(const wheel of wheels)wheel.rotation.x=distance*2*Math.PI;
      if (wet) coat ??= attach("slicker", body);
      coat?.setEnabled(wet);
      const t = (distance * Math.PI * 2) / 1.5;
      const walk = moving ? 1 : 0;
      body.position.y = walk * (0.026 * Math.cos(2 * t) - 0.026);
      body.position.y -= 0.15 * unload;
      body.rotation.y = walk * 0.069 * Math.sin(t);
      if(handcart){
        // Shorten torso bounce while bracing against the fixed crossbar.
        body.position.y*=.16;
        body.rotation.y=0;
      }
      for (const { side, hip, knee, arm } of sides) {
        arm.rotation.z=side*(handcart?.048:.089);
        if (seated) {
          hip.rotation.x = -1.49;
          knee.rotation.x = 1.49;
          arm.rotation.x = -0.42;
          continue;
        }
        const swing = side * Math.cos(t) * walk;
        hip.rotation.x = -0.405 * swing - 0.076 * walk - 0.46 * unload;
        knee.rotation.x =
          0.93 * unload +
          walk * (0.12 + 0.69 * Math.max(0, side * Math.sin(t)));
        arm.rotation.x =
          -0.98 * unload + 0.31 * swing - (observing ? 0.3 : 0.04);
        // Wrist height at the counter is independent of visitor stature.
        if (carrying) arm.rotation.x=-.96;
        if(pushing)arm.rotation.x=-1.12;
        if(handcart)arm.rotation.x=-.932+body.position.y*1.5;
        if (side * reach > 0) {
          const target = 1.16 / root.scaling.y;
          const angle = Math.acos((1.324 - target) / 0.7) - 0.125;
          arm.rotation.x -= (angle - 0.04) * Math.abs(reach);
        }
      }
    };
  };
}
