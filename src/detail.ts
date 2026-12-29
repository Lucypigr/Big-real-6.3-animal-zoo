export type Level = "" | "-mid" | "-far";
// Distance in world metres. Only a return across the inner boundary
// upgrades the mesh so bobbing cameras do not churn skeleton instances.
export function level(
  distance: number,
  last: Level | undefined,
  animal: boolean,
): Level {
  if (!animal) return distance > (last === "-far" ? 15 : 18) ? "-far" : "";
  if (distance < (last === "" ? 4.85 : 4.45)) return "";
  return distance > (last === "-far" ? 9 : 11) ? "-far" : "-mid";
}

import type { MorphTargetManager, TransformNode } from "@babylonjs/core";

// Babylon 9.40 clones managers for animated instances. Disposing the
// instantiated entries drops the mesh reference but leaves the manager
// registered on the scene, along with its GPU texture array.
export function ownMorphs(
  root: TransformNode,
  templates: readonly MorphTargetManager[],
) {
  const owned = new Set<MorphTargetManager>();
  for (const mesh of root.getChildMeshes()) {
    const manager = mesh.morphTargetManager;
    if (manager && !templates.includes(manager)) owned.add(manager);
  }
  if (owned.size)
    root.onDisposeObservable.addOnce(() => {
      for (const manager of owned) manager.dispose();
    });
}
