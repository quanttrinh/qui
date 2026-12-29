import { createPandaPlugin } from "@pandacss/eslint-plugin";

// Binds the plugin to this package, because lint runs from the repository root.
const root = new URL("../../..", import.meta.url).pathname;
const { rules } = await createPandaPlugin({ cwd: root, configPath: `${root}panda.config.ts` });

export default { meta: { name: "@pandacss" }, rules };
