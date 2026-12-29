/// <reference types="node" />
import { createJiti } from "jiti";

import type {
  colorRoles,
  createScheme,
  cssVariableNames,
  schemeToColors,
} from "../../src/utilities/theme";
import type { Config } from "../config";

interface ThemeModule {
  colorRoles: typeof colorRoles;
  createScheme: typeof createScheme;
  cssVariableNames: typeof cssVariableNames;
  schemeToColors: typeof schemeToColors;
}

/** jiti resolves the Material package's extensionless imports. Without `moduleCache`, watch builds see changes. */
async function loadThemeModule(config: Config): Promise<ThemeModule> {
  const jiti = createJiti(config.file.themeEntry, {
    interopDefault: true,
    moduleCache: false,
  });
  return jiti.import<ThemeModule>(config.file.themeEntry);
}

function declarations(
  variables: ReturnType<ThemeModule["schemeToColors"]>,
  theme: ThemeModule,
): string {
  return theme.colorRoles
    .map((role) => `${theme.cssVariableNames[role]}:${variables[role]};`)
    .join("");
}

function registrations(
  light: ReturnType<ThemeModule["schemeToColors"]>,
  theme: ThemeModule,
): string {
  return theme.colorRoles
    .map(
      (role) =>
        `@property ${theme.cssVariableNames[role]}{syntax:'<color>';inherits:true;initial-value:${light[role]};}`,
    )
    .join("");
}

/** Generates the document-only theme stylesheet directly, which keeps Panda's `:host` fallback out of it. */
export async function generateThemeCss(config: Config, layerOrder: string): Promise<string> {
  const theme = await loadThemeModule(config);
  const light = theme.schemeToColors(theme.createScheme({ dark: false }));
  const dark = theme.schemeToColors(theme.createScheme({ dark: true }));

  return `${layerOrder}${registrations(light, theme)}@layer base{:root{${declarations(light, theme)}}.dark{${declarations(dark, theme)}}}`;
}
