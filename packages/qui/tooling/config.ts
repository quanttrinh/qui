/// <reference types="node" />
import { join } from "node:path";

/** Absolute paths and fixed inputs used by the package build. */
export interface Config {
  root: string;
  source: {
    src: string;
    components: string;
    utilities: string;
    theme: string;
    /** Panda include glob, relative to the package root. */
    include: string;
  };
  output: {
    dist: string;
    shared: string;
    hydrate: string;
    types: string;
    utilities: string;
    styledSystem: string;
    /** Styled-system directory name, relative to the package root. */
    styledSystemName: string;
    test: string;
  };
  file: {
    packageJson: string;
    lockfile: string;
    pandaConfig: string;
    tsconfig: string;
    themeEntry: string;
    themeCss: string;
    sharedCss: string;
  };
  /** Files that invalidate the generated stylesheet. */
  configInputs: string[];
  binary: {
    pandaPackage: string;
    pandaWorkspace: string;
  };
}

export function createConfig(root: string): Config {
  const executable = process.platform === "win32" ? "panda.cmd" : "panda";
  const styledSystem = join(root, "styled-system");
  const types = join(root, "dist", "types");

  return {
    root,
    source: {
      src: join(root, "src"),
      components: join(root, "src", "components"),
      utilities: join(root, "src", "utilities"),
      theme: join(root, "src", "utilities", "theme"),
      include: "./src/**/*.{ts,tsx}",
    },
    output: {
      dist: join(root, "dist"),
      shared: join(root, "dist", "standalone"),
      hydrate: join(root, "dist", "ssr"),
      types,
      utilities: join(root, "dist", "utilities"),
      styledSystem,
      styledSystemName: "styled-system",
      test: join(root, ".stencil-test"),
    },
    file: {
      packageJson: join(root, "package.json"),
      lockfile: join(root, "..", "..", "bun.lock"),
      pandaConfig: join(root, "panda.config.ts"),
      tsconfig: join(root, "tsconfig.build.json"),
      themeEntry: join(root, "src", "utilities", "theme", "index.ts"),
      themeCss: join(styledSystem, "theme.css"),
      sharedCss: join(styledSystem, "styles.css"),
    },
    configInputs: [join(root, "panda.config.ts")],
    binary: {
      pandaPackage: join(root, "node_modules", ".bin", executable),
      pandaWorkspace: join(root, "..", "..", "node_modules", ".bin", executable),
    },
  };
}
