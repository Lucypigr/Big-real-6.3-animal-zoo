import { build } from "esbuild";
// Bundle Babylon's shader imports in one pass for offline serving.
export default {
  base: "./",
  plugins: [
    {
      name: "field-runtime",
      apply: "build",
      async load(id) {
        if (!id.endsWith("/src/main.ts")) return;
        const out = await build({
          entryPoints: [id],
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
        return 'import(/* @vite-ignore */ new URL("./era.js", document.baseURI).href).catch(e=>{window.dispatchEvent(new Event("booterror"));console.error(e)})';
      },
    },
  ],
};
