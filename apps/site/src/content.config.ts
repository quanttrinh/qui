import { glob } from "astro/loaders";
import { defineCollection } from "astro:content";

/** The library's own READMEs, so the reference has a single source. */
const readmes = defineCollection({
  loader: glob({
    base: "../../packages/qui/src/components",
    pattern: ["README.md", "qui-*/README.md"],
    generateId: ({ entry }) => /^qui-([^/]+)/.exec(entry)?.[1] ?? "guide",
  }),
});

export const collections = { readmes };
