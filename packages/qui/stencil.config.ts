/// <reference types="node" />
import type { Config } from "@stencil/core";

import { createNodeLogger } from "@stencil/core/sys/node";
import { typesOutputTarget } from "@stencil/types-output-target";

import { createConfig } from "./tooling/config";
import { createPandaDriver } from "./tooling/panda/panda-driver";
import { pandacssTransform } from "./tooling/plugins/rollup/pandacss";
import { stylesPlugin } from "./tooling/plugins/stencil/styles";
import { preactTypesOutputTarget } from "./tooling/stencil/preact-types";
import { utilitiesOutputTarget } from "./tooling/stencil/utilities-output-target";

/** Test, spec, and e2e source files are not part of the Stencil build. */
const testSourceFilePattern = /\.(?:test|spec|e2e)\.(?:ts|tsx)$/;

/** Test support files are not part of the Stencil build. */
const testSupportPathPattern = /(?:^|\/)(?:test-utils|vitest\.(?:config|setup)\.ts)(?:\/|$)/;

const build = createConfig(__dirname);
const logger = createNodeLogger();
const pandaDriver = createPandaDriver(build);
const isTest = process.env.NODE_ENV === "test";
const isDev = process.argv.some((argument) => argument === "--dev" || argument === "--watch");
const testProject = process.env.STENCIL_TEST_PROJECT;
const needsHydrate =
  !isTest ||
  testProject === undefined ||
  testProject === "all" ||
  testProject === "unit" ||
  testProject === "integration";

const outputTargets: NonNullable<Config["outputTargets"]> = [
  isTest
    ? {
        type: "www" as const,
        dir: build.output.test,
        serviceWorker: null,
      }
    : {
        type: "www" as const,
        serviceWorker: null,
        copy: [
          { src: build.file.sharedCss, dest: "styles.css" },
          { src: build.file.themeCss, dest: "theme.css" },
        ],
      },
];

if (!isTest) {
  outputTargets.push({
    type: "standalone",
    dir: build.output.shared,
    customElementsExportBehavior: "single-export-module",
  });
}

outputTargets.push(
  {
    type: "global-style",
    input: "./src/styles-entry.css",
    fileName: "qui.css",
    inject: "none",
  },
  {
    type: "global-style",
    input: "./src/theme-entry.css",
    fileName: "theme.css",
    inject: "none",
  },
);

if (needsHydrate) {
  outputTargets.push({
    type: "ssr",
    dir: build.output.hydrate,
    skipInDev: false,
    minify: !isTest && !isDev,
  });
}

if (!isTest) {
  outputTargets.push(utilitiesOutputTarget(build, logger));
}

if (!isTest && !isDev) {
  outputTargets.push(
    typesOutputTarget({
      reactTypesPath: "dist/types/react.d.ts",
      solidTypesPath: "dist/types/solid.d.ts",
    }),
    preactTypesOutputTarget(build.output.types),
  );
}

export const config: Config = {
  namespace: "qui",
  generateExportMaps: true,
  logger,
  plugins: [stylesPlugin({ config: build, driver: pandaDriver, logger })],
  rolldownPlugins: {
    before: pandacssTransform({ config: build, driver: pandaDriver, logger }),
  },
  tsconfig: build.file.tsconfig,
  watchIgnoredRegex: [testSourceFilePattern, testSupportPathPattern],
  outputTargets,
};
