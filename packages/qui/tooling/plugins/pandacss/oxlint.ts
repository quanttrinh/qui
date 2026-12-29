import { createPandaPlugin } from "@pandacss/eslint-plugin";

// The package's `@pandacss/eslint-plugin/oxlint` entry reads the Panda config
// from the working directory. Lint runs from the repository root, so bind the
// project to this package as the plugin README suggests for monorepos.
const root = new URL("../../..", import.meta.url).pathname;
const { rules } = await createPandaPlugin({ cwd: root, configPath: `${root}panda.config.ts` });

export default { meta: { name: "@pandacss" }, rules };
