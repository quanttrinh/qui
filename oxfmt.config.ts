import { defineConfig } from "oxfmt";

export default defineConfig({
  // Generated files only; everything else, including workflow YAML, is checked.
  ignorePatterns: ["CHANGELOG.md", "pnpm-lock.yaml"],
  sortImports: {
    groups: [
      "type-import",
      ["value-builtin", "value-external"],
      "type-internal",
      "value-internal",
      ["type-parent", "type-sibling", "type-index"],
      ["value-parent", "value-sibling", "value-index"],
      "unknown",
    ],
  },
  sortPackageJson: {
    sortScripts: false,
  },
});
