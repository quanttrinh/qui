import type { Compiler, NodeDriver } from "@pandacss/compiler";

import { createNodeDriver } from "@pandacss/compiler";

import type { Config } from "../config";

import { splitLayerOrder, type SplitLayerOrder } from "./css";

/** Shared Panda compiler and stylesheet generation for the build and transformer. */
export interface PandaDriver {
  /** Compiler used by `@pandacss/transformer`, once the main driver is ready. */
  getCompiler: () => Compiler | undefined;
  /** Creates the main driver before the transformer runs. */
  ensureMain: () => Promise<void>;
  /** Regenerates the main stylesheet and returns it with Panda's layer order. */
  generateStyles: () => Promise<SplitLayerOrder>;
  /** Reloads the driver after a config change. */
  reload: () => Promise<void>;
}

/**
 * Creates the shared Panda driver.
 *
 * The initial `panda codegen` bootstrap must stay synchronous because Stencil
 * needs `styled-system/css` before it reads the components. The drivers below handle CSS generation and transform work.
 */
export function createPandaDriver(config: Config): PandaDriver {
  let mainDriver: NodeDriver | undefined;
  let mainPromise: Promise<NodeDriver> | undefined;

  async function ensureMainDriver(): Promise<NodeDriver> {
    mainPromise ??= createNodeDriver({
      cwd: config.root,
      configPath: config.file.pandaConfig,
    }).then((driver) => {
      mainDriver = driver;
      return driver;
    });
    return mainPromise;
  }

  return {
    getCompiler: () => mainDriver?.compiler,
    async ensureMain(): Promise<void> {
      await ensureMainDriver();
    },
    async generateStyles(): Promise<SplitLayerOrder> {
      const driver = await ensureMainDriver();
      driver.parseFiles();
      return splitLayerOrder(driver.cssgen({ minify: true }).css, (statement) =>
        driver.compiler.hasLayerDeclaration(statement),
      );
    },
    async reload(): Promise<void> {
      if (mainPromise !== undefined) {
        await mainDriver?.reload();
      }
    },
  };
}
