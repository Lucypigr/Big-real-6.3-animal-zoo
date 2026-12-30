import { readRigUrls } from "./tools/rig-urls.mjs";
import { createHash } from "node:crypto";
import { build } from "esbuild";
// Bundle Babylon's shader imports in one pass for offline serving.
export default {
  base: "./",
  define: { __RIG_URLS__: JSON.stringify(readRigUrls()) },
  plugins: [
    {
      name: "field-runtime",
      apply: "build",
      async load(id) {
        if (!id.endsWith("/src/main.ts")) return;
        const out = await build({
          entryPoints: [id],
          define: { __RIG_URLS__: JSON.stringify(readRigUrls(true)) },
          bundle: true,
          format: "esm",
          target: "es2022",
          minify: true,
          write: false,
          legalComments: "eof",
        });
        const worker = await build({
          entryPoints: ["src/forecast.worker.js"],
          bundle: true,
          format: "esm",
          target: "es2022",
          minify: true,
          write: false,
        });
        this.emitFile({
          type: "asset",
          fileName: "forecast.worker.js",
          source: worker.outputFiles[0].contents,
        });
        this.emitFile({
          type: "asset",
          fileName: "era.js",
          source: out.outputFiles[0].contents,
        });
        // Pages may keep the old runtime under its stable filename. Change
        // the entry URL when either member of the simulation pair changes.
        const revision = createHash("sha256")
          .update(out.outputFiles[0].contents)
          .update(worker.outputFiles[0].contents)
          .digest("hex").slice(0, 16);
        return `import(/* @vite-ignore */ new URL("./era.js?v=${revision}", document.baseURI).href).catch(e=>{window.dispatchEvent(new Event("booterror"));console.error(e)})`;
      },
    },
  ],
};
