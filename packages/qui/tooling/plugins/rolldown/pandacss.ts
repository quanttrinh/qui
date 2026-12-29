import type { Config } from "@stencil/core";

import { rolldown as pandaRolldown } from "@pandacss/transformer";

import type { PandaDriver } from "../../panda/panda-driver";

type RolldownPlugin = NonNullable<NonNullable<Config["rolldownPlugins"]>["before"]>[number];

/** Runs only Panda's source transformer. `stylesPlugin` owns codegen and CSS. */
export function pandacssTransform(driver: PandaDriver): RolldownPlugin[] {
  // The return type needs `rolldown`, which the transformer does not depend on.
  const transformer: unknown = pandaRolldown({ getCompiler: () => driver.getCompiler() });
  return [
    {
      name: "qui-panda-transform",
      async buildStart(): Promise<void> {
        await driver.ensureMain();
      },
    },
    ...((Array.isArray(transformer) ? transformer : [transformer]) as RolldownPlugin[]),
  ];
}
