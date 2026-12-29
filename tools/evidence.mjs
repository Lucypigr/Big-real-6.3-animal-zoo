// Keep each release's runs together even when only one suite is repeated.
import { readFileSync } from "node:fs";
export const version = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url), "utf8"),
).version;
export const evidence = (name) =>
  "docs/" + name + "-" + version.replaceAll(".", "") + ".json";
