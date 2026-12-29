import { join } from "node:path";

/** Absolute paths used by the package build. */
export interface Config {
  root: string;
  source: { utilities: string; theme: string };
  output: { shared: string; hydrate: string; utilities: string; test: string };
  file: {
    pandaConfig: string;
    tsconfig: string;
    themeEntry: string;
    themeCss: string;
    sharedCss: string;
  };
  /** Files that invalidate the generated stylesheet. */
  configInputs: string[];
  /** The package's `panda` CLI. */
  pandaBin: string;
}

export function createConfig(root: string): Config {
  const styledSystem = join(root, "styled-system");
  const theme = join(root, "src", "utilities", "theme");
  const pandaConfig = join(root, "panda.config.ts");

  return {
    root,
    source: { utilities: join(root, "src", "utilities"), theme },
    output: {
      shared: join(root, "dist", "standalone"),
      hydrate: join(root, "dist", "ssr"),
      utilities: join(root, "dist", "utilities"),
      test: join(root, ".stencil-test"),
    },
    file: {
      pandaConfig,
      tsconfig: join(root, "tsconfig.build.json"),
      themeEntry: join(theme, "index.ts"),
      themeCss: join(styledSystem, "theme.css"),
      sharedCss: join(styledSystem, "styles.css"),
    },
    configInputs: [pandaConfig],
    pandaBin: join(root, "node_modules", ".bin", "panda"),
  };
}
