import { decode } from "./archive.ts";
type Store = Pick<Storage, "getItem" | "setItem">;
export const saveKey = "biosphere.1.";
export const fileLimit = 3_000_000;
export function fits(raw: string) {
  return (
    raw.length <= fileLimit &&
    new TextEncoder().encode(raw).byteLength <= fileLimit
  );
}
// Validate both generations before rotation. A failed quota write must
// never be mistaken for corrupt player data.
export function rotate(store: Store, id: string, raw: string) {
  if (!fits(raw)) throw Error("存檔超過 3 MB，已保留舊檔");
  try {
    decode(raw);
  } catch {
    throw Error("目前進度未通過存檔檢查，已保留舊檔");
  }
  const old = store.getItem(id);
  if (old !== null) {
    let backup = id + ".bak";
    try {
      decode(old);
    } catch {
      const prefix = id + ".invalid." + Date.now();
      backup = prefix;
      for (let n = 1; store.getItem(backup) !== null; n++)
        backup = prefix + "." + n;
    }
    store.setItem(backup, old);
  }
  store.setItem(id, raw);
}
export function resume(store: Store) {
  const id = saveKey + "自動";
  let invalid = false;
  for (const suffix of ["", ".bak"]) {
    const raw = store.getItem(id + suffix);
    if (raw === null) continue;
    try {
      return { data: decode(raw), backup: !!suffix, invalid };
    } catch {
      invalid = true;
    }
  }
  return { data: undefined, backup: false, invalid };
}
