import stencil from "@stencil/eslint-plugin";
import { defineConfig } from "oxlint";

// Oxlint's high-signal categories plus the typescript-eslint
// `recommended-type-checked` rules that Oxlint files under `pedantic`.
// Formatting and import order belong to oxfmt.
export default defineConfig({
  plugins: ["eslint", "typescript", "unicorn", "oxc", "import", "promise", "jsx-a11y", "vitest"],
  categories: {
    correctness: "error",
    suspicious: "error",
    perf: "error",
  },
  options: {
    typeAware: true,
    typeCheck: true,
    denyWarnings: true,
    reportUnusedDisableDirectives: "error",
  },
  env: {
    builtin: true,
    es2024: true,
  },
  ignorePatterns: [
    "**/dist/",
    "**/.astro/",
    "spikes/",
    "packages/qui/{styled-system,www,loader,docs,.stencil,.stencil-test}/",
  ],
  rules: {
    "eslint/eqeqeq": ["error", "smart"],
    "typescript/consistent-type-imports": "error",
    "typescript/no-explicit-any": "error",
    "typescript/no-import-type-side-effects": "error",
    "typescript/no-unsafe-argument": "error",
    "typescript/no-unsafe-assignment": "error",
    "typescript/no-unsafe-call": "error",
    "typescript/no-unsafe-member-access": "error",
    "typescript/no-unsafe-return": "error",
    "typescript/restrict-template-expressions": "error",
    // Not in typescript-eslint's recommended set; JSON and DOM query
    // boundaries need plain assertions.
    "typescript/no-unsafe-type-assertion": "off",
    // Vitest accepts a failure message as the second argument.
    "vitest/valid-expect": ["error", { maxArgs: 2 }],
  },
  overrides: [
    {
      files: ["packages/qui/src/**"],
      env: { browser: true },
      jsPlugins: [
        { name: "stencil", specifier: "@stencil/eslint-plugin" },
        "./packages/qui/tooling/plugins/pandacss/oxlint.ts",
      ],
      rules: {
        ...stencil.configs.oxlint,
        // `css()`, `token()` and the context factory are pure helpers.
        "stencil/ban-side-effects": [
          "error",
          ["css", "cva", "token", "positionTry", "createContext"],
        ],

        // Panda's `recommended` preset, plus logical properties for RTL support.
        "@pandacss/extraction-diagnostics": "error",
        "@pandacss/file-not-included": "error",
        "@pandacss/no-debug": "error",
        "@pandacss/no-deprecated": "error",
        "@pandacss/no-dynamic-styling": "error",
        "@pandacss/no-invalid-nesting": "error",
        "@pandacss/no-invalid-token-paths": "error",
        "@pandacss/no-unsafe-token-fn-usage": "error",
        "@pandacss/prefer-token": ["error", { categories: ["colors"] }],
        "@pandacss/no-physical-properties": "error",

        // Custom elements implement APG widgets (listbox, combobox, tabs) on
        // generic elements because native controls cannot be styled to MD3.
        "jsx-a11y/prefer-tag-over-role": "off",
      },
    },
    {
      // These watches target props supplied by `OptionControlMixin`, which the
      // Stencil plugin cannot associate with the component class.
      files: [
        "packages/qui/src/components/qui-select/qui-select.tsx",
        "packages/qui/src/components/qui-combobox/qui-combobox.tsx",
      ],
      rules: { "stencil/no-unused-watch": "off" },
    },
    {
      files: ["**/*.test.{ts,tsx}", "**/tests/**"],
      rules: {
        "vitest/require-mock-type-parameters": "off",
      },
    },
  ],
});
