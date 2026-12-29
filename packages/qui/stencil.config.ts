/// <reference types="node" />
import type { Config } from "@stencil/core";

import { pandacss, writeIfChanged } from "./tooling/panda";
import { themeCss } from "./tooling/theme-css";

const panda = await pandacss(__dirname);
writeIfChanged(`${__dirname}/styled-system/theme.css`, themeCss());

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
    { type: "global-style", input: "./src/theme-entry.css", fileName: "theme.css" },
  ],
};
