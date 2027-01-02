import { checkPackage, createPackageFromTarballData } from "@arethetypeswrong/core";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { publint } from "publint";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { componentTags } from "../src/utilities/styles/component-tags";

const root = fileURLToPath(new URL("..", import.meta.url));

describe("the published package", () => {
  let directory: string;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), "qui-package-"));
  });

  afterEach(() => {
    rmSync(directory, { recursive: true });
  });

  it("has valid entry points, and types that resolve in a bundler", async () => {
    // npm prints an array on some versions and an object keyed by package name on others.
    const raw = JSON.parse(
      execFileSync("npm", ["pack", "--json", "--ignore-scripts", "--pack-destination", directory], {
        cwd: root,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      }),
    ) as unknown;
    const entries: unknown[] = Array.isArray(raw)
      ? raw
      : Object.values(raw as Record<string, unknown>);
    const { filename } = entries[0] as { filename: string };
    const tarball = readFileSync(join(directory, filename));
    const { messages } = await publint({ pack: { tarball: new Uint8Array(tarball).buffer } });
    const result = await checkPackage(createPackageFromTarballData(tarball), {
      excludeEntrypoints: [/\.css$/u],
    });

    expect(messages).toEqual([]);

    // Stencil and Panda emit extensionless imports, which only bundler resolution accepts.
    const problems = (result.types === false ? [] : result.problems).filter(
      (problem) =>
        ("resolutionKind" in problem && problem.resolutionKind === "bundler") ||
        ("resolutionOption" in problem && problem.resolutionOption === "bundler"),
    );
    expect(result.types).not.toBe(false);
    expect(problems).toEqual([]);
    // Type checking the whole package is slow while the browser projects run.
  }, 60_000);

  it("exports what Panda needs in an app that uses it as a design system", () => {
    const scope = join(directory, "node_modules", "@quanttrinh");
    mkdirSync(scope, { recursive: true });
    symlinkSync(root, join(scope, "qui"));
    writeFileSync(
      join(directory, "panda.config.mjs"),
      'export default { designSystem: "@quanttrinh/qui", include: [], outdir: "styled-system" };',
    );

    execFileSync(join(root, "node_modules", ".bin", "panda"), ["codegen"], {
      cwd: directory,
      stdio: "pipe",
    });
    execFileSync(
      join(root, "node_modules", ".bin", "panda"),
      ["cssgen", "--outfile", "styled-system/styles.css"],
      {
        cwd: directory,
        stdio: "pipe",
      },
    );

    expect(readFileSync(join(directory, "styled-system/css/index.js"), "utf8")).toContain(
      "@quanttrinh/qui/css/css",
    );
    const consumerCss = readFileSync(join(directory, "styled-system/styles.css"), "utf8");
    expect(consumerCss).toContain("qui-button");
    expect(consumerCss).toContain(":not(:defined):not(.hydrated)");
    expect(consumerCss).toContain("visibility: hidden");
    expect(consumerCss).toContain("display: none !important");
  });

  it("keeps the Panda preset component tag list in sync with package exports", () => {
    const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as {
      exports: Record<string, unknown>;
    };
    const exportedTags = Object.keys(pkg.exports)
      .filter((key) => key.startsWith("./qui-"))
      .map((key) => key.slice(2));

    expect(new Set(componentTags)).toEqual(new Set(exportedTags));
  });
});

describe("the published stylesheet", () => {
  const css = readFileSync(join(root, "dist/assets/styles.css"), "utf8");

  // A consumer's Panda plugin replaces a combined `@layer` statement with its own CSS.
  it("declares each layer separately, in order", () => {
    const names = [...css.matchAll(/@layer ([\w, ]+);/gu)].map(([, name]) => name);

    expect(names.slice(0, 5)).toEqual(["reset", "base", "tokens", "recipes", "utilities"]);
    expect(names).not.toContain("reset, base, tokens, recipes, utilities");
  });

  it("sets the theme on the document only", () => {
    const selectors = [...css.matchAll(/([^{}]*)\{[^{}]*--md-sys-color-primary:/gu)];

    expect(selectors.map(([, selector]) => selector?.trim())).toEqual([":root, .qui-theme"]);
  });
});
