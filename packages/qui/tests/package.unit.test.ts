import { checkPackage, createPackageFromTarballData } from "@arethetypeswrong/core";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { publint } from "publint";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { colorRoles, cssVariableNames } from "../src/utilities/theme/color-roles.js";

const root = fileURLToPath(new URL("..", import.meta.url));

function readStyles(file: string): string {
  return readFileSync(join(root, "dist/assets", file), "utf8");
}

describe("the published package", () => {
  let directory: string;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), "qui-package-"));
  });

  afterEach(() => {
    rmSync(directory, { recursive: true });
  });

  it("has valid entry points, and types that resolve in a bundler", async () => {
    const [{ filename }] = JSON.parse(
      execFileSync("npm", ["pack", "--json", "--ignore-scripts", "--pack-destination", directory], {
        cwd: root,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      }),
    ) as [{ filename: string }];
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

    expect(readFileSync(join(directory, "styled-system/css/index.js"), "utf8")).toContain(
      "@quanttrinh/qui/css/css",
    );
  });
});

describe("the published stylesheets", () => {
  // A consumer's Panda plugin replaces a combined `@layer` statement with its own CSS.
  it.each(["theme.css", "styles.css"])("%s declares each layer separately, in order", (file) => {
    const names = [...readStyles(file).matchAll(/@layer ([\w, ]+);/gu)].map(([, name]) => name);

    expect(names.slice(0, 5)).toEqual(["reset", "base", "tokens", "recipes", "utilities"]);
    expect(names).not.toContain("reset, base, tokens, recipes, utilities");
  });

  it("theme.css sets every color for both schemes, on the document only", () => {
    const css = readStyles("theme.css");
    const [, light, dark] = /:root\{([^}]*)\}\.dark\{([^}]*)\}/u.exec(css) ?? [];

    expect(css).not.toContain(":host");
    for (const role of colorRoles) {
      const name = cssVariableNames[role];
      expect(css).toContain(`@property ${name}{`);
      expect(light).toContain(`${name}:#`);
      expect(dark).toContain(`${name}:#`);
    }
    expect(light).not.toBe(dark);
  });
});
