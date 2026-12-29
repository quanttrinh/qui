import { fileURLToPath } from "node:url";

/** Shared config for packages whose unit tests run in Node against qui internals. */
export default {
  resolve: {
    alias: {
      "@quanttrinh/qui/internal": fileURLToPath(
        new URL("./packages/qui/src/utilities/internal/index.ts", import.meta.url),
      ),
    },
  },
  test: {
    include: ["src/**/*.unit.test.{ts,tsx}"],
    environment: "node",
  },
};
