import type { Config } from "@stencil/core";

import { createNodeDriver } from "@pandacss/compiler";
import { rolldown as pandaTransformer } from "@pandacss/transformer";
import { existsSync, readFileSync, watchFile, writeFileSync } from "node:fs";
import { join } from "node:path";

type RolldownPlugin = NonNullable<NonNullable<Config["rolldownPlugins"]>["before"]>[number];

/** Leaves an unchanged file alone, so a watch build does not start another one. */
export function writeIfChanged(file: string, contents: string): void {
  if (!existsSync(file) || readFileSync(file, "utf8") !== contents) {
    writeFileSync(file, contents);
  }
}

/** Generates `styled-system`, which Stencil needs before it reads a component, and keeps it current. */
export async function pandacss(root: string): Promise<RolldownPlugin[]> {
  const driver = await createNodeDriver({ cwd: root, configPath: join(root, "panda.config.ts") });
  function writeStyles(): void {
    driver.parseFiles();
    // The CSS entries declare each layer separately: a consumer's Panda plugin replaces a combined `@layer` with its own CSS.
    const { css } = driver.cssgen({ minify: true, emitLayerDeclaration: false });
    writeIfChanged(join(root, "styled-system/styles.css"), css);
  }

  async function update(): Promise<void> {
    const { hasChanged } = await driver.reload();
    if (hasChanged) {
      driver.codegen({ cwd: root });
    }
    writeStyles();
  }

  let running: Promise<void> | undefined;
  /** Stencil starts several bundles at once; they share one run. */
  function updateOnce(): Promise<void> {
    running ??= update().finally(() => {
      running = undefined;
    });
    return running;
  }

  driver.codegen({ cwd: root });
  writeStyles();

  // Stencil does not bundle when only the Panda config changes, so `buildStart` misses it.
  for (const file of [driver.configPath, ...driver.configDependencies]) {
    if (file !== undefined && !file.includes("node_modules")) {
      watchFile(driver.resolvePath(file), { persistent: false, interval: 500 }, () => {
        updateOnce().catch(console.error);
      });
    }
  }

  // The return type needs `rolldown`, which the transformer does not depend on.
  const transformer = pandaTransformer({ getCompiler: () => driver.compiler }) as RolldownPlugin;
  return [
    {
      name: "qui-panda",
      buildStart: updateOnce,
    },
    transformer,
  ];
}
