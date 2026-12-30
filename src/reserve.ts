import { fresh, edit, hire, N, type Tool } from "./world.ts";

// Build through the same placement, isolation and cash checks as the player.
export function valley(mixed = false, foxes = false) {
  const w = fresh();
  function put(x: number, z: number, t: Tool, young = false) {
    const reason = edit(w, z * N + x, t, mixed && young);
    if (reason) throw Error(t + " (" + x + "," + z + ") " + reason);
  }
  for (let z = 1; z <= (foxes ? 6 : 9); z++)
    put(7, z, z === 9 ? "觀景臺" : "步道");
  put(6, 1, "茶屋");
  if (!foxes) {
    put(6, 8, "步道");
    put(6, 9, "步道");
  }
  function pen(
    left: number,
    right: number,
    front: number,
    back: number,
    doorX: number,
    doorZ: number,
  ) {
    for (let x = left; x <= right; x++)
      for (let z = front; z <= back; z++) {
        if (x !== left && x !== right && z !== front && z !== back) continue;
        put(
          x,
          z,
          (x === 6 && z === 4) || (x === 8 && z === 6)
            ? "觀景臺"
            : x === doorX && z === doorZ
              ? "工作門"
              : "圍欄",
        );
      }
  }
  pen(3, 6, 2, 7, 6, 3);
  pen(8, 12, 2, 7, 8, 5);
  if (foxes) {
    // Two separate ranges with a clear view from opposite sides of the path.
    put(5, 3, "食臺");
    put(9, 5, "食臺");
    put(4, 6, "池塘");
    put(11, 3, "池塘");
    put(5, 4, "赤狐", true);
    put(9, 6, "北極狐", true);
    hire(w, true);
    w.open = true;
    return w;
  }
  pen(5, 10, 10, 13, 6, 10);
  for (const [x, z] of [
    [5, 4],
    [5, 5],
    [4, 4],
    [4, 5],
    [10, 5],
    [6, 12],
  ])
    put(x, z, "池塘");
  for (const [x, z] of [
    [5, 3],
    [9, 5],
    [6, 11],
  ])
    put(x, z, "食臺");
  put(5, 4, "錦鯉", true);
  put(4, 5, "錦鯉");
  put(9, 6, "黑鳶", true);
  put(8, 11, "異齒龍", true);
  hire(w, true);
  w.open = true;
  return w;
}
