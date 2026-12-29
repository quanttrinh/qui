import { defineConfig } from "astro/config";

// `--base` is set by the Pages workflow, because previews live in subfolders.
export default defineConfig({
  site: "https://quanttrinh.github.io",
  trailingSlash: "always",
  markdown: {
    shikiConfig: {
      themes: { light: "github-light-high-contrast", dark: "github-dark-high-contrast" },
    },
  },
});
