import type { Config } from "@stencil/core";

import { createPreactTypes } from "@stencil/types-output-target";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

type CustomOutputTarget = Extract<NonNullable<Config["outputTargets"]>[number], { type: "custom" }>;

const PREACT_JSX_IMPORT = "import type { JSX } from 'preact';";
const CAPITALIZED_EVENT = /^( {2}'on)([A-Z])/gmu;

/**
 * Corrects two mistakes in the upstream Preact declarations:
 *
 * 1. `HTMLAttributes` is a top-level export of `preact`. Preact 11 removed it
 *    from the `JSX` namespace.
 * 2. Preact listens for the exact text after `on` on custom elements, so
 *    `checkedchange` is `oncheckedchange`, not `onCheckedchange`.
 */
export function fixPreactTypes(declarations: string): string {
  return declarations
    .replace(PREACT_JSX_IMPORT, "import type { HTMLAttributes } from 'preact';")
    .replaceAll("JSX.HTMLAttributes<", "HTMLAttributes<")
    .replaceAll(
      CAPITALIZED_EVENT,
      (_match, prefix: string, initial: string) => `${prefix}${initial.toLowerCase()}`,
    );
}

/** Writes `preact.d.ts`. Replace with `typesOutputTarget` once upstream is fixed. */
export function preactTypesOutputTarget(dir: string): CustomOutputTarget {
  return {
    type: "custom",
    name: "preact-types",
    async generator(config, compilerCtx, buildCtx) {
      const { name } = JSON.parse(await readFile(join(config.rootDir, "package.json"), "utf8")) as {
        name: string;
      };
      const declarations = createPreactTypes({
        components: buildCtx.components,
        stencilPackageName: name,
        importPath: "preact",
      });
      await compilerCtx.fs.writeFile(join(dir, "preact.d.ts"), fixPreactTypes(declarations));
    },
  };
}
