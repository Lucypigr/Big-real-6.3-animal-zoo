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
