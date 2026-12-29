import { defineVitestConfig } from "@stencil/vitest/config";
import { playwright } from "@vitest/browser-playwright";
import { fileURLToPath } from "node:url";

const testDefaults = {
  testTimeout: 15_000,
  hookTimeout: 30_000,
};

const allBrowsers = ["chromium", "firefox", "webkit"] as const;
const mainBrowsers =
  process.env.TEST_ALL_BROWSERS === undefined ? (["chromium"] as const) : allBrowsers;

export default defineVitestConfig({
  // Absolute, so tools that load this config from the repo root find it too.
  stencilConfig: fileURLToPath(new URL("stencil.config.ts", import.meta.url)),
  optimizeDeps: {
    include: ["@stencil/vitest"],
  },
  test: {
    projects: [
      {
        test: {
          ...testDefaults,
          name: "unit",
          include: ["src/**/*.unit.test.{ts,tsx}", "tooling/**/*.unit.test.{ts,tsx}"],
          environment: "node",
        },
      },
      {
        test: {
          ...testDefaults,
          name: "integration",
          include: ["src/**/*.integration.test.ts"],
          environment: "node",
        },
      },
      {
        test: {
          ...testDefaults,
          name: "browser",
          include: ["src/**/*.browser.test.{ts,tsx}", "tests/**/*.browser.test.{ts,tsx}"],
          exclude: ["**/*.smoke.browser.test.{ts,tsx}"],
          setupFiles: ["./vitest.setup.ts"],
          browser: {
            enabled: true,
            provider: playwright(),
            headless: true,
            instances: mainBrowsers.map((browser) => ({ browser })),
          },
        },
      },
      {
        test: {
          ...testDefaults,
          name: "smoke",
          include: ["tests/**/*.smoke.browser.test.{ts,tsx}"],
          setupFiles: ["./vitest.setup.ts"],
          browser: {
            enabled: true,
            provider: playwright(),
            headless: true,
            instances: allBrowsers.map((browser) => ({ browser })),
          },
        },
      },
    ],
  },
});
