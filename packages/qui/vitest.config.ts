import { defineVitestConfig } from "@stencil/vitest/config";
import { playwright } from "@vitest/browser-playwright";

const testDefaults = {
  testTimeout: 15_000,
  hookTimeout: 30_000,
};

const allBrowsers = ["chromium", "firefox", "webkit"] as const;
const mainBrowsers =
  process.env.TEST_ALL_BROWSERS === undefined ? (["chromium"] as const) : allBrowsers;

export default defineVitestConfig({
  optimizeDeps: {
    include: ["@stencil/vitest"],
  },
  test: {
    // Firefox handles every page's mouse events in turn: https://github.com/Comcast/react-data-grid/pull/4233
    maxWorkers: "50%",
    projects: [
      {
        test: {
          ...testDefaults,
          name: "unit",
          include: [
            "src/**/*.unit.test.{ts,tsx}",
            "tooling/**/*.unit.test.{ts,tsx}",
            "tests/**/*.unit.test.ts",
          ],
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
