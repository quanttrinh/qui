/// <reference types="node" />
import type { Config } from "@stencil/core";

import { pandacss } from "./tooling/panda";

const panda = await pandacss(__dirname);

export const config: Config = {
  namespace: "qui",
  // Slower than the default, but one button is 1 kB smaller in an app.
  jsMinifier: "terser",
  generateExportMaps: true,
  rolldownPlugins: { before: panda },
  tsconfig: "tsconfig.build.json",
  watchIgnoredRegex: [/\.test\.tsx?$/, /\/tests\//],
  outputTargets: [
    { type: "www" },
    {
      type: "standalone",
      customElementsExportBehavior: "single-export-module",
      // The dev server uses `www` and must keep the last production build, which `build` clears itself.
      skipInDev: true,
      empty: false,
    },
    { type: "ssr", minify: true, empty: false },
    { type: "global-style", input: "./src/styles-entry.css", fileName: "styles.css" },
  ],
};
